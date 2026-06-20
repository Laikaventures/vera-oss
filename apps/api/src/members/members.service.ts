import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Member, MemberRole, MemberStatus, OwnershipType } from './entities/member.entity';
import { JoinBuildingDto } from './dto/join-building.dto';
import { BuildingsService } from '../buildings/buildings.service';

@Injectable()
export class MembersService {
  constructor(
    @InjectRepository(Member)
    private membersRepo: Repository<Member>,
    private buildingsService: BuildingsService,
  ) {}

  async requestJoin(dto: JoinBuildingDto, clerkUserId: string): Promise<Member> {
    const building = await this.buildingsService.findByInviteCode(dto.inviteCode);

    const existing = await this.membersRepo.findOne({
      where: { clerkUserId, buildingId: building.id },
    });
    if (existing) throw new ConflictException('Already a member or pending');

    const member = this.membersRepo.create({
      clerkUserId,
      buildingId: building.id,
      status: MemberStatus.PENDING,
      name: dto.name,
      fracao: dto.fracao,
      ownershipType: dto.ownershipType,
      permilagem: dto.permilagem,
    });
    return this.membersRepo.save(member);
  }

  async approve(memberId: string, clerkUserId: string): Promise<Member> {
    const member = await this.membersRepo.findOne({ where: { id: memberId } });
    if (!member) throw new NotFoundException('Member not found');

    await this.assertRepresentante(clerkUserId, member.buildingId);

    member.status = MemberStatus.APPROVED;
    return this.membersRepo.save(member);
  }

  async reject(memberId: string, clerkUserId: string): Promise<Member> {
    const member = await this.membersRepo.findOne({ where: { id: memberId } });
    if (!member) throw new NotFoundException('Member not found');

    await this.assertRepresentante(clerkUserId, member.buildingId);

    member.status = MemberStatus.REJECTED;
    return this.membersRepo.save(member);
  }

  /**
   * Members of a building, with contact PII (email, phone) only for the
   * representante. clerkUserId (internal auth id) is never exposed.
   */
  async findByBuilding(
    buildingId: string,
    viewerClerkId?: string,
  ): Promise<Record<string, any>[]> {
    const members = await this.membersRepo.find({ where: { buildingId } });
    const includeContacts = await this.isRepresentante(viewerClerkId, buildingId);
    return members.map((m) => {
      const view: Record<string, any> = {
        id: m.id,
        name: m.name,
        fracao: m.fracao,
        role: m.role,
        status: m.status,
        ownershipType: m.ownershipType,
        permilagem: m.permilagem,
      };
      if (includeContacts) {
        view.email = m.email;
        view.phone = m.phone;
      }
      return view;
    });
  }

  private async isRepresentante(
    clerkUserId: string | undefined,
    buildingId: string,
  ): Promise<boolean> {
    if (!clerkUserId) return false;
    const actor = await this.membersRepo.findOne({
      where: {
        clerkUserId,
        buildingId,
        role: MemberRole.REPRESENTANTE,
        status: MemberStatus.APPROVED,
      },
    });
    return !!actor;
  }

  async findByUser(clerkUserId: string): Promise<Member[]> {
    return this.membersRepo.find({
      where: { clerkUserId, status: MemberStatus.APPROVED },
      relations: { building: true },
    });
  }

  async updateProfile(
    memberId: string,
    clerkUserId: string,
    data: { name?: string; email?: string; phone?: string; fracao?: string; ownershipType?: string; permilagem?: number },
  ): Promise<Member> {
    const member = await this.membersRepo.findOne({ where: { id: memberId, clerkUserId } });
    if (!member) throw new NotFoundException('Member not found');

    if (data.name !== undefined) member.name = data.name;
    if (data.email !== undefined) member.email = data.email;
    if (data.phone !== undefined) member.phone = data.phone;
    if (data.fracao !== undefined) member.fracao = data.fracao;
    if (data.ownershipType !== undefined) member.ownershipType = data.ownershipType as OwnershipType;
    if (data.permilagem !== undefined) member.permilagem = data.permilagem;

    return this.membersRepo.save(member);
  }

  async promote(memberId: string, clerkUserId: string): Promise<Member> {
    const member = await this.membersRepo.findOne({ where: { id: memberId } });
    if (!member) throw new NotFoundException('Member not found');

    await this.assertRepresentante(clerkUserId, member.buildingId);

    member.role = MemberRole.REPRESENTANTE;
    return this.membersRepo.save(member);
  }

  private async assertRepresentante(
    clerkUserId: string,
    buildingId: string,
  ): Promise<void> {
    const actor = await this.membersRepo.findOne({
      where: {
        clerkUserId,
        buildingId,
        role: MemberRole.REPRESENTANTE,
        status: MemberStatus.APPROVED,
      },
    });
    if (!actor) throw new ForbiddenException('Only representantes can do this');
  }
}
