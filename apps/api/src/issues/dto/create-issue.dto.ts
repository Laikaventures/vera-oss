import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { IssueUrgency } from '../entities/issue.entity';

export class CreateIssueDto {
  @IsNotEmpty()
  @IsString()
  title: string;

  @IsNotEmpty()
  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsEnum(IssueUrgency)
  urgency?: IssueUrgency;
}
