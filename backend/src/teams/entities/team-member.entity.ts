import {
  Entity,
  PrimaryColumn,
  ManyToOne,
  CreateDateColumn,
  Index,
  Column,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Team } from './team.entity';
import { User } from '../../users/entities/user.entity';

export enum TeamMemberRole {
  MEMBER = 'member',
  LEADER = 'leader',
  MANAGER = 'manager',
}

@Entity('team_members')
@Index(['teamId', 'userId'], { unique: true })
export class TeamMember {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @PrimaryColumn({ type: 'uuid' })
  teamId: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @PrimaryColumn({ type: 'uuid' })
  userId: string;

  @ApiProperty({ enum: TeamMemberRole, example: TeamMemberRole.MEMBER })
  @Column({
    type: 'enum',
    enum: TeamMemberRole,
    default: TeamMemberRole.MEMBER,
  })
  role: TeamMemberRole;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @CreateDateColumn({ type: 'timestamp' })
  joinedAt: Date;

  // 关系定义

  @ManyToOne(() => Team, (team) => team.members, {
    onDelete: 'CASCADE',
  })
  team: Team;

  @ManyToOne(() => User, (user) => user.teamMemberships, {
    onDelete: 'CASCADE',
  })
  user: User;

  // 计算属性

  get isLeader(): boolean {
    return this.role === TeamMemberRole.LEADER;
  }

  get isManager(): boolean {
    return this.role === TeamMemberRole.MANAGER;
  }

  // 方法

  promoteToLeader(): void {
    this.role = TeamMemberRole.LEADER;
  }

  promoteToManager(): void {
    this.role = TeamMemberRole.MANAGER;
  }

  demoteToMember(): void {
    this.role = TeamMemberRole.MEMBER;
  }
}