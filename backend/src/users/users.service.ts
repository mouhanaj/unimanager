
import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';

import { User, UserDocument, UserRole } from './schemas/user.schema.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,
  ) {}

  // CREATE USER
  async create(createUserDto: CreateUserDto) {
    const existingUser = await this.userModel.findOne({
      email: createUserDto.email.toLowerCase(),
    });

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(
      createUserDto.password,
      12,
    );

    const newUser = new this.userModel({
      ...createUserDto,
      email: createUserDto.email.toLowerCase(),
      password: hashedPassword,
      role: UserRole.STUDENT,
    });

    const savedUser = await newUser.save();

    const { password: _password, ...safeUser } =
    savedUser.toObject();

    return safeUser;
  }

  // GET ALL USERS
  async findAll() {
    return this.userModel
      .find()
      .select('-password')
      .exec();
  }

  // GET USER BY ID
  async findOne(id: string) {
    const user = await this.userModel
      .findById(id)
      .select('-password')
      .exec();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  // UPDATE USER
  async update(id: string, updateUserDto: UpdateUserDto) {
    const user = await this.userModel.findById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (updateUserDto.email) {
      const existingUser = await this.userModel.findOne({
        email: updateUserDto.email.toLowerCase(),
        _id: { $ne: id },
      });

      if (existingUser) {
        throw new ConflictException('Email already exists');
      }
    }

    const updatedData = { ...updateUserDto };

    if (updatedData.email) {
      updatedData.email = updatedData.email.toLowerCase();
    }

    if (updatedData.password) {
      updatedData.password = await bcrypt.hash(
        updatedData.password,
        12,
      );
    }

    Object.assign(user, updatedData);

    const savedUser = await user.save();
    const { password: _password, ...safeUser } =
    savedUser.toObject();

    return safeUser;
  }

  // DELETE USER
  async remove(id: string) {
    const user = await this.userModel.findByIdAndDelete(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return { message: 'User deleted successfully' };
  }
}
