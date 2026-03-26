import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { Customer } from '../customers/entities/customer.entity';
import { Opportunity } from '../opportunities/entities/opportunity.entity';
import { Order } from '../orders/entities/order.entity';
import { OrderItem } from '../orders/entities/order-item.entity';
import { Product } from '../products/entities/product.entity';
import { Interaction } from '../interactions/entities/interaction.entity';
import { Team } from '../teams/entities/team.entity';
import { TeamMember } from '../teams/entities/team-member.entity';
import { Tag } from '../tags/entities/tag.entity';
import { CustomerTag } from '../tags/entities/customer-tag.entity';
import { DatabaseService } from './database.service';

const entities = [
  User,
  Customer,
  Opportunity,
  Order,
  OrderItem,
  Product,
  Interaction,
  Team,
  TeamMember,
  Tag,
  CustomerTag,
];

@Global()
@Module({
  imports: [TypeOrmModule.forFeature(entities)],
  providers: [DatabaseService],
  exports: [TypeOrmModule, DatabaseService],
})
export class DatabaseModule {}