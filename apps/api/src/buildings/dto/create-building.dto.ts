import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateBuildingDto {
  @IsNotEmpty()
  @IsString()
  address: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  postalCode?: string;

  @IsOptional()
  @IsString()
  concelho?: string;

  @IsOptional()
  @IsString()
  freguesia?: string;

  @IsOptional()
  @IsString()
  empresaName?: string;

  @IsOptional()
  @IsEmail()
  empresaEmail?: string;

  @IsOptional()
  @IsString()
  managementType?: string;
}
