import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Observable } from "rxjs";
import { AuthenticatedRequest } from "../interfaces/request-context.interface";
import { ContextService } from "../services/context.service";

@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    if (context.getType() !== "http") {
      return next.handle();
    }

    const member = context.switchToHttp().getRequest<AuthenticatedRequest>().member;
    if (!member) {
      return next.handle();
    }

    return new Observable((subscriber) => {
      const subscription = ContextService.runWithMemberContext(member, () =>
        next.handle().subscribe(subscriber),
      );
      return () => subscription.unsubscribe();
    });
  }
}
