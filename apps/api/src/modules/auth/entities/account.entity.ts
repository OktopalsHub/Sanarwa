import { Entity, Column, ManyToOne, JoinColumn, Index } from "typeorm";
import type { User } from "../../user/entities/user.entity";
import { BaseEntity } from "../../../common/database/entities/base.entity";

@Entity("account")
@Index(["userId"])
@Index(["providerId", "accountId"], {
  unique: true,
  where: "provider_id IS NOT NULL AND account_id IS NOT NULL",
})
export class Account extends BaseEntity {
  @Column({ type: "varchar", length: 36 })
  userId: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  accountId?: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  providerId?: string | null;

  @Column({ type: "text", nullable: true })
  accessToken?: string | null;

  @Column({ type: "text", nullable: true })
  refreshToken?: string | null;

  @Column({ type: "text", nullable: true })
  idToken?: string | null;

  @Column({ type: "timestamp", nullable: true })
  accessTokenExpiresAt?: Date | null;

  @Column({ type: "timestamp", nullable: true })
  refreshTokenExpiresAt?: Date | null;

  @Column({ type: "text", nullable: true })
  scope?: string | null;

  @Column({ type: "text", nullable: true })
  password?: string | null;

  @ManyToOne("User", (user: User) => user.accounts, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;
}
