import { Controller, ParseUUIDPipe } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';

import { PaginationDto } from '@app/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @MessagePattern('users.create')
  create(@Payload() createUser: CreateUserDto) {
    return this.usersService.create(createUser);
  }

  @MessagePattern('users.findAll')
  findAll(@Payload() pagination: PaginationDto) {
    return this.usersService.findAll(pagination);
  }

  @MessagePattern('users.findOne')
  findOne(@Payload('id', new ParseUUIDPipe({ version: '7' })) id: string) {
    return this.usersService.findOne(id);
  }

  @MessagePattern('users.update')
  update(@Payload() updateUser: UpdateUserDto) {
    const { id, ...data } = updateUser;
    return this.usersService.update(id, data);
  }

  @MessagePattern('users.remove')
  remove(@Payload('id', new ParseUUIDPipe({ version: '7' })) id: string) {
    return this.usersService.remove(id);
  }
}
