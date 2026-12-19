import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ModuleRef, Reflector } from "@nestjs/core";
import { PUBLIC_KEY } from "../../modules/auth/decorators/public.decorator";
import { OrganizationService } from "../../modules/organization/organization.service";
import { TenantMemberService } from "../../modules/tenant-member/tenant-member.service";
import { TenantMemberRole } from "../enums";
import { AuthenticatedRequest, MemberContext } from "../interfaces/request-context.interface";

@Injectable()
export class TenantContextGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly moduleRef: ModuleRef,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userId = request.user?.id ?? request.auth?.principalId;
    if (!userId) {
      throw new UnauthorizedException("User not authenticated");
    }

    const rawTenantId =
      request.params?.tenantId ||
      request.headers["x-tenant-id"] ||
      (request.auth as { activeOrganizationId?: string | null } | undefined)?.activeOrganizationId;
    const tenantId = Array.isArray(rawTenantId) ? rawTenantId[0] : rawTenantId;
    if (!tenantId) {
      throw new ForbiddenException(
        "Tenant ID required via X-Tenant-ID header, session, or route param",
      );
    }

    const member = await this.findMembership(tenantId, userId);
    if (!member) {
      throw new ForbiddenException("User is not a member of this tenant");
    }

    request.member = member;
    return true;
  }

  private async findMembership(tenantId: string, userId: string): Promise<MemberContext | null> {
    const organizationService = this.lookup(OrganizationService);
    if (organizationService) {
      const membership = await organizationService.getMembership(tenantId, userId);
      if (membership) {
        return {
          id: membership.id,
          userId: membership.userId,
          tenantId: membership.organizationId,
          role: toRole(membership.role),
        };
      }
    }

    const tenantMemberService = this.lookup(TenantMemberService);
    if (tenantMemberService) {
      const member = await tenantMemberService.getMemberByUserId(tenantId, userId);
      if (member) {
        return {
          id: member.id,
          userId: member.user.id,
          tenantId: member.tenant.id,
          role: member.role,
        };
      }
    }

    return null;
  }

  private lookup<T>(token: new (...args: never[]) => T): T | undefined {
    try {
      return this.moduleRef.get<T>(token, { strict: false });
    } catch {
      return undefined;
    }
  }
}

function toRole(role: string): TenantMemberRole {
  if (role === "owner") return TenantMemberRole.OWNER;
  if (role === "admin") return TenantMemberRole.ADMIN;
  if (role === "viewer") return TenantMemberRole.VIEWER;
  return TenantMemberRole.MEMBER;
}
