import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  OneToMany,
  ManyToOne,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Exclude } from 'class-transformer';
import { Customer } from '../../customers/entities/customer.entity';
import { Opportunity } from '../../opportunities/entities/opportunity.entity';
import { Interaction } from '../../interactions/entities/interaction.entity';
import { Team } from '../../teams/entities/team.entity';
import { TeamMember } from '../../teams/entities/team-member.entity';

export enum UserRole {
  ADMIN = 'admin',
  SALES = 'sales',
  MARKETING = 'marketing',
  CUSTOMER_SERVICE = 'customer_service',
  MANAGER = 'manager',
}

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
}

@Entity('users')
export class User {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'john.doe' })
  @Column({ type: 'varchar', length: 50, unique: true })
  @Index({ unique: true })
  username: string;

  @ApiProperty({ example: 'john.doe@example.com' })
  @Column({ type: 'varchar', length: 100, unique: true })
  @Index({ unique: true })
  email: string;

  @ApiProperty({ example: 'John Doe' })
  @Column({ type: 'varchar', length: 100, nullable: true })
  fullName: string;

  @Exclude()
  @Column({ type: 'varchar', length: 255 })
  passwordHash: string;

  @ApiProperty({ example: '+8613800138000', required: false })
  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @ApiProperty({ example: 'https://example.com/avatar.jpg', required: false })
  @Column({ type: 'varchar', length: 500, nullable: true })
  avatarUrl: string;

  @ApiProperty({ enum: UserRole, example: UserRole.SALES })
  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.SALES,
  })
  @Index()
  role: UserRole;

  @ApiProperty({ enum: UserStatus, example: UserStatus.ACTIVE })
  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.ACTIVE,
  })
  @Index()
  status: UserStatus;

  @ApiProperty({ example: '2024-01-01T10:00:00.000Z', required: false })
  @Column({ type: 'timestamp', nullable: true })
  lastLoginAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @CreateDateColumn({ type: 'timestamp' })
  @Index()
  createdAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', required: false })
  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  @Index()
  deletedAt: Date;

  // 关系定义

  @OneToMany(() => Customer, (customer) => customer.user)
  customers: Customer[];

  @OneToMany(() => Opportunity, (opportunity) => opportunity.assignedTo)
  assignedOpportunities: Opportunity[];

  @OneToMany(() => Interaction, (interaction) => interaction.user)
  interactions: Interaction[];

  @OneToMany(() => Team, (team) => team.manager)
  managedTeams: Team[];

  @OneToMany(() => TeamMember, (teamMember) => teamMember.user)
  teamMemberships: TeamMember[];

  // 计算属性

  get isAdmin(): boolean {
    return this.role === UserRole.ADMIN;
  }

  get isActive(): boolean {
    return this.status === UserStatus.ACTIVE;
  }

  // 方法

  updateLastLogin(): void {
    this.lastLoginAt = new Date();
  }

  suspend(): void {
    this.status = UserStatus.SUSPENDED;
    this.updatedAt = new Date();
  }

  activate(): void {
    this.status = UserStatus.ACTIVE;
    this.updatedAt = new Date();
  }

  deactivate(): void {
    this.status = UserStatus.INACTIVE;
    this.updatedAt = new Date();
  }

  changePassword(newPasswordHash: string): void {
    this.passwordHash = newPasswordHash;
    this.updatedAt = new Date();
  }

  updateProfile(data: Partial<User>): void {
    Object.assign(this, data);
    this.updatedAt = new Date();
  }
}