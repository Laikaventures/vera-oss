import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { OwnershipType } from '../entities/member.entity';

export class JoinBuildingDto {
  @IsNotEmpty()
  @IsString()
  inviteCode: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  fracao?: string;

  @IsOptional()
  @IsEnum(OwnershipType)
  ownershipType?: OwnershipType;

  @IsOptional()
  @IsNumber()
  permilagem?: number;
}
