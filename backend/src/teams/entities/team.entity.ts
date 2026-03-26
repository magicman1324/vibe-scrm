import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { User } from '../../users/entities/user.entity';
import { TeamMember } from './team-member.entity';

export enum TeamStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

@Entity('teams')
export class Team {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: '销售一部' })
  @Column({ type: 'varchar', length: 100 })
  name: string;

  @ApiProperty({ example: '负责华北地区销售业务', required: false })
  @Column({ type: 'text', nullable: true })
  description: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', required: false })
  @Column({ type: 'uuid', nullable: true })
  @Index()
  managerId: string;

  @ManyToOne(() => User, (user) => user.managedTeams, {
    onDelete: 'SET NULL',
  })
  manager: User;

  @ApiProperty({ enum: TeamStatus, example: TeamStatus.ACTIVE })
  @Column({
    type: 'enum',
    enum: TeamStatus,
    default: TeamStatus.ACTIVE,
  })
  @Index()
  status: TeamStatus;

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

  @OneToMany(() => TeamMember, (teamMember) => teamMember.team, {
    cascade: true,
  })
  members: TeamMember[];

  // 计算属性

  get memberCount(): number {
    return this.members ? this.members.length : 0;
  }

  get isActive(): boolean {
    return this.status === TeamStatus.ACTIVE;
  }

  // 方法

  activate(): void {
    this.status = TeamStatus.ACTIVE;
    this.updatedAt = new Date();
  }

  deactivate(): void {
    this.status = TeamStatus.INACTIVE;
    this.updatedAt = new Date();
  }

  setManager(managerId: string): void {
    this.managerId = managerId;
    this.updatedAt = new Date();
  }

  updateInfo(data: Partial<Team>): void {
    Object.assign(this, data);
    this.updatedAt = new Date();
  }

  addMember(userId: string, role: TeamMemberRole = TeamMemberRole.MEMBER): void {
    if (!this.members) {
      this.members = [];
    }
    // 检查是否已经是成员
    const existingMember = this.members.find(member => member.userId === userId);
    if (!existingMember) {
      const newMember = new TeamMember();
      newMember.teamId = this.id;
      newMember.userId = userId;
      newMember.role = role;
      this.members.push(newMember);
    }
  }

  removeMember(userId: string): void {
    if (this.members) {
      this.members = this.members.filter(member => member.userId !== userId);
    }
  }

  changeMemberRole(userId: string, role: TeamMemberRole): void {
    if (this.members) {
      const member = this.members.find(m => m.userId === userId);
      if (member) {
        member.role = role;
      }
    }
  }
}

// 需要从team-member导入Role枚举
import { TeamMemberRole } from './team-member.entity';