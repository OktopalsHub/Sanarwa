import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Patch,
  Req,
  UnauthorizedException,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { IsEnum, IsObject, IsOptional, IsString } from "class-validator";
import { MessagePriority } from "./message.entity";
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { CurrentTenantId } from "../../common/decorators/current-context.decorator";
import { TenantContextGuard } from "../../common/guards";
import { ApiKeyAuthGuard } from "../api-key/guards/api-key-auth.guard";
import { Public } from "../auth/decorators/public.decorator";
import { AuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  BulkNotificationResponseDto,
  NotificationResponseDto,
  NotificationStatusDto,
} from "./dto/notification-response.dto";
import { BulkMessageDto, SendMessageDto } from "./dto/send-message.dto";
import { MessagingService } from "./messaging.service";

export class UpdateMessageDto {
  @IsOptional()
  @IsString()
  data?: string;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsObject()
  variables?: Record<string, any>;

  @IsOptional()
  @IsEnum(MessagePriority)
  priority?: MessagePriority;

  @IsOptional()
  @IsString()
  scheduledAt?: string;
}

@ApiTags("messaging")
@Controller("messaging")
export class MessagingController {
  constructor(private readonly messagingService: MessagingService) {}

  @Post("send")
  @Public()
  @UseGuards(ApiKeyAuthGuard)
  @ApiOperation({ summary: "Send a single message (SDK)" })
  @ApiHeader({ name: "X-API-Key", description: "API Key for authentication", required: true })
  @ApiResponse({
    status: 201,
    description: "Message sent successfully",
    type: NotificationResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: "Bad Request - Invalid message data",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - Invalid or missing API key",
  })
  async sendMessage(
    @Body() sendMessageDto: SendMessageDto,
    @Req() req: { apiKey?: { tenantId?: string; projectId?: string } },
    @Headers("x-idempotency-key") idempotencyKey?: string,
  ) {
    const tenantId = req.apiKey?.tenantId;
    const projectId = req.apiKey?.projectId;
    if (!tenantId || !projectId) {
      throw new UnauthorizedException("API key is missing tenant or project");
    }

    return this.messagingService.sendMessage(
      {
        ...sendMessageDto,
        metadata: { ...sendMessageDto.metadata, projectId },
      },
      tenantId,
      idempotencyKey,
    );
  }

  @Post("send-bulk")
  @Public()
  @UseGuards(ApiKeyAuthGuard)
  @ApiOperation({ summary: "Send multiple messages in bulk (SDK)" })
  @ApiHeader({ name: "X-API-Key", description: "API Key for authentication", required: true })
  @ApiHeader({ name: "X-Tenant", description: "Tenant ID", required: false })
  @ApiResponse({
    status: 201,
    description: "Bulk messages sent successfully",
    type: BulkNotificationResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: "Bad Request - Invalid bulk message data",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - Invalid or missing API key",
  })
  async sendBulkMessages(
    @Body() bulkMessageDto: BulkMessageDto,
    @Req() req: { apiKey?: { tenantId?: string; projectId?: string } },
  ) {
    const tenantId = req.apiKey?.tenantId;
    const projectId = req.apiKey?.projectId;
    if (!tenantId || !projectId) {
      throw new UnauthorizedException("API key is missing tenant or project");
    }

    return this.messagingService.sendBulkMessages(
      {
        ...bulkMessageDto,
        messages: bulkMessageDto.messages.map((message) => ({
          ...message,
          metadata: { ...message.metadata, projectId },
        })),
      },
      tenantId,
    );
  }

  @Get()
  @UseGuards(AuthGuard, TenantContextGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get messages with pagination" })
  @ApiResponse({
    status: 200,
    description: "Messages retrieved",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized",
  })
  async getMessages(@Query() query: any, @CurrentTenantId() tenantId?: string) {
    return this.messagingService.getTenantMessages(query, tenantId);
  }

  @Get("stats/delivery")
  @UseGuards(AuthGuard, TenantContextGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get delivery statistics" })
  @ApiResponse({
    status: 200,
    description: "Delivery stats retrieved",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized",
  })
  async getDeliveryStats(@Query() query: any, @CurrentTenantId() tenantId?: string) {
    return this.messagingService.getDeliveryStats(query, tenantId);
  }

  @Get("stats/breakdown")
  @UseGuards(AuthGuard, TenantContextGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get daily and per-channel delivery breakdown for a window" })
  @ApiResponse({
    status: 200,
    description: "Delivery breakdown retrieved",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized",
  })
  async getDeliveryBreakdown(@Query() query: any, @CurrentTenantId() tenantId?: string) {
    return this.messagingService.getDeliveryBreakdown(query, tenantId);
  }

  @Get(":id/status")
  @UseGuards(AuthGuard, TenantContextGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get message status" })
  @ApiResponse({
    status: 200,
    description: "Message status retrieved",
    type: NotificationStatusDto,
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized",
  })
  @ApiResponse({
    status: 404,
    description: "Message not found",
  })
  async getMessageStatus(@Param("id") messageId: string, @CurrentTenantId() tenantId?: string) {
    return this.messagingService.getMessageStatus(messageId, tenantId);
  }

  @Get(":id/deliveries")
  @UseGuards(AuthGuard, TenantContextGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get message delivery reports" })
  @ApiResponse({
    status: 200,
    description: "Delivery reports retrieved",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized",
  })
  @ApiResponse({
    status: 404,
    description: "Message not found",
  })
  async getDeliveryReports(@Param("id") messageId: string, @CurrentTenantId() tenantId?: string) {
    return this.messagingService.getDeliveryReports(messageId, tenantId);
  }

  @Get(":id")
  @UseGuards(AuthGuard, TenantContextGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get message log detail" })
  @ApiResponse({ status: 200, description: "Message detail retrieved" })
  @ApiResponse({ status: 404, description: "Message not found" })
  async getMessageDetail(@Param("id") messageId: string, @CurrentTenantId() tenantId?: string) {
    return this.messagingService.getMessageDetail(messageId, tenantId);
  }

  @Delete(":id")
  @UseGuards(AuthGuard, TenantContextGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Cancel a scheduled message" })
  @ApiResponse({
    status: 200,
    description: "Message cancelled successfully",
  })
  @ApiResponse({
    status: 400,
    description: "Bad Request - Message already sent or cannot be cancelled",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized",
  })
  @ApiResponse({
    status: 404,
    description: "Message not found",
  })
  async cancelMessage(@Param("id") messageId: string, @CurrentTenantId() tenantId?: string) {
    return this.messagingService.cancelMessage(messageId, tenantId);
  }

  @Patch(":id")
  @UseGuards(AuthGuard, TenantContextGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Edit a scheduled message (title/body/data/priority/send time)" })
  @ApiResponse({
    status: 200,
    description: "Scheduled message updated successfully",
  })
  @ApiResponse({
    status: 400,
    description: "Bad Request - Message already started or cannot be edited",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized",
  })
  @ApiResponse({
    status: 404,
    description: "Message not found",
  })
  async updateScheduledMessage(
    @Param("id") messageId: string,
    @Body() dto: UpdateMessageDto,
    @CurrentTenantId() tenantId?: string,
  ) {
    return this.messagingService.updateScheduledMessage(
      messageId,
      {
        data: dto.data,
        subject: dto.subject,
        variables: dto.variables,
        priority: dto.priority,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
      },
      tenantId,
    );
  }
}
