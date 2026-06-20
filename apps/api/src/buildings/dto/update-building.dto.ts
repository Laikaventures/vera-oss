import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
} from 'class-validator';

/**
 * Whitelist of building fields a representante may edit. Binding this (instead
 * of a raw Record<string, any>) lets the ValidationPipe strip everything else,
 * preventing mass-assignment of sensitive columns like inviteCode.
 */
export class UpdateBuildingDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() postalCode?: string;
  @IsOptional() @IsString() concelho?: string;
  @IsOptional() @IsString() freguesia?: string;
  @IsOptional() @IsInt() numFracoes?: number | null;
  @IsOptional() @IsInt() yearBuilt?: number | null;
  @IsOptional() @IsString() nif?: string;
  @IsOptional() @IsString() managementType?: string;

  @IsOptional() @IsString() empresaName?: string;
  @IsOptional() @IsString() empresaEmail?: string;
  @IsOptional() @IsString() empresaNif?: string;
  @IsOptional() @IsString() empresaPhone?: string;
  @IsOptional() @IsString() empresaAddress?: string;
  @IsOptional() @IsString() empresaWebsite?: string;
  @IsOptional() @IsArray() empresaEmails?: Array<{
    email: string;
    label: string;
    isDefault: boolean;
  }>;

  @IsOptional() @IsBoolean() notifyAllUpdates?: boolean;
  @IsOptional() @IsBoolean() notifyResolvedOnly?: boolean;
  @IsOptional() @IsBoolean() notifyOwnIssuesOnly?: boolean;
  @IsOptional() @IsBoolean() autoFollowup?: boolean;
}
