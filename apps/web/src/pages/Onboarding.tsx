import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser, useClerk } from '@clerk/clerk-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import api from '@/lib/api';
import CompanySearch, { type Company } from '@/components/CompanySearch';
import AddressAutocomplete from '@/components/AddressAutocomplete';
import PhoneInput from '@/components/PhoneInput';

type Step =
  | 'profile'
  | 'choice'
  | 'building-address'
  | 'management-type'
  | 'empresa'
  | 'join-building';

const steps: Record<string, number> = {
  profile: 0,
  choice: 1,
  'building-address': 2,
  'management-type': 3,
  empresa: 4,
  'join-building': 2,
};
const totalSteps = 5;

export default function Onboarding() {
  const { user } = useUser();
  const navigate = useNavigate();
  const { signOut } = useClerk();
  const [step, setStep] = useState<Step>('profile');
  const [loading, setLoading] = useState(false);

  const [profile, setProfile] = useState({
    name: user?.fullName || '',
    email: user?.primaryEmailAddress?.emailAddress || '',
    phone: '',
  });

  const [address, setAddress] = useState({
    street: '',
    number: '',
    floor: '',
    postalCode: '',
    concelho: '',
    freguesia: '',
    name: '',
  });
  const [manualAddress, setManualAddress] = useState(false);

  const [managementType, setManagementType] = useState<
    'empresa' | 'condominos' | ''
  >('');

  const [empresa, setEmpresa] = useState({
    empresaName: '',
    empresaEmail: '',
    empresaPhone: '',
    empresaNif: '',
  });

  const [join, setJoin] = useState({
    inviteCode: '',
    fracao: '',
    ownershipType: '',
    permilagem: '',
  });

  // Restore answers if we sent the user to /subscribe and they came back.
  useEffect(() => {
    const saved = localStorage.getItem('vera_onboarding');
    if (!saved) return;
    localStorage.removeItem('vera_onboarding');
    try {
      const d = JSON.parse(saved);
      if (d.profile) setProfile(d.profile);
      if (d.address) setAddress(d.address);
      if (d.managementType) setManagementType(d.managementType);
      if (d.empresa) setEmpresa(d.empresa);
      if (d.step) setStep(d.step);
    } catch {
      /* ignore */
    }
  }, []);

  const buildFullAddress = () => {
    let addr = address.street;
    if (address.number) addr += ` ${address.number}`;
    if (address.floor) addr += `, ${address.floor}`;
    if (address.postalCode) addr += `, ${address.postalCode}`;
    if (address.freguesia) addr += ` ${address.freguesia}`;
    if (address.concelho) addr += `, ${address.concelho}`;
    return addr;
  };

  const handleCreateBuilding = async () => {
    setLoading(true);
    try {
      const payload: Record<string, string> = {
        address: buildFullAddress(),
        name: address.name,
        postalCode: address.postalCode,
        concelho: address.concelho,
        freguesia: address.freguesia,
        managementType,
      };
      if (managementType === 'empresa') {
        payload.empresaName = empresa.empresaName;
        payload.empresaEmail = empresa.empresaEmail;
      }

      const res = await api.post('/buildings', payload);
      const buildingId = res.data.id;

      const members = await api.get(`/buildings/${buildingId}/members`);
      const myMember = members.data?.[0];
      if (myMember) {
        await api
          .patch(`/members/${myMember.id}/profile`, {
            name: profile.name,
            email: profile.email,
            phone: profile.phone,
          })
          .catch(() => {});
      }

      // Optional, unvalidated NIF: persist only when it's a real 9-digit value
      // so a partial entry never blocks the company enrichment below.
      const nifDigits = empresa.empresaNif.replace(/\D/g, '');
      const empresaNif = nifDigits.length === 9 ? nifDigits : undefined;
      if (managementType === 'empresa' && (empresa.empresaPhone || empresaNif)) {
        await api
          .patch(`/buildings/${buildingId}`, {
            empresaPhone: empresa.empresaPhone || undefined,
            empresaNif,
          })
          .catch(() => {});
      }

      // P1: enrich the shared company list from real onboarding — always (even
      // when picked from the list), so the email/phone/NIF the representante
      // provides gets saved back to the company. Deduped server-side.
      if (managementType === 'empresa' && empresa.empresaName) {
        api
          .post('/companies', {
            name: empresa.empresaName,
            email: empresa.empresaEmail || undefined,
            phone: empresa.empresaPhone || undefined,
            nif: empresaNif,
          })
          .catch(() => {});
      }

      toast.success('Prédio criado! Bem-vindo à Vera.');
      navigate(`/buildings/${buildingId}`);
    } catch {
      // Creating a building is free and starts the 7-day trial — no paywall here.
      toast.error('Erro ao criar prédio');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinBuilding = async () => {
    setLoading(true);
    try {
      await api.post('/members/join', {
        inviteCode: join.inviteCode,
        name: profile.name,
        fracao: join.fracao,
        ownershipType: join.ownershipType || undefined,
        permilagem: join.permilagem ? parseFloat(join.permilagem) : undefined,
      });
      toast.success('Pedido de adesão enviado! O representante irá aprovar.');
      navigate('/dashboard');
    } catch {
      toast.error('Código de convite inválido');
    } finally {
      setLoading(false);
    }
  };

  const subtitle: Record<Step, string> = {
    profile: 'Fale-nos um pouco sobre si.',
    choice: 'Como quer começar?',
    'building-address': 'Onde fica o seu prédio?',
    'management-type': 'Como é gerido o condomínio?',
    empresa: 'Dados da empresa de gestão.',
    'join-building': 'Junte-se ao seu prédio.',
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <button
        type="button"
        onClick={() => signOut(() => navigate('/'))}
        className="absolute right-4 top-4 text-sm text-muted-foreground hover:text-foreground"
      >
        Sair
      </button>
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center">
          <img src="/vera-mark.svg" alt="" className="mx-auto h-12 w-12" />
          <h1 className="mt-4 text-2xl font-bold">Bem-vindo à Vera</h1>
          <p className="mt-1 text-muted-foreground">{subtitle[step]}</p>
        </div>

        <div className="flex justify-center gap-2">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 w-8 rounded-full transition-colors ${
                i <= steps[step] ? 'bg-primary' : 'bg-stone-200'
              }`}
            />
          ))}
        </div>

        <Card>
          <CardContent className="pt-6">
            {step === 'profile' && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Nome
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border px-3 py-2.5"
                    value={profile.name}
                    onChange={(e) =>
                      setProfile({ ...profile, name: e.target.value })
                    }
                    placeholder="O seu nome completo"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Email
                  </label>
                  <input
                    type="email"
                    className="w-full rounded-md border px-3 py-2.5"
                    value={profile.email}
                    onChange={(e) =>
                      setProfile({ ...profile, email: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Telefone
                  </label>
                  <PhoneInput
                    onChange={(v) => setProfile((p) => ({ ...p, phone: v }))}
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Para receber notificações por WhatsApp.
                  </p>
                </div>
                <Button
                  className="w-full"
                  onClick={() => setStep('choice')}
                  disabled={!profile.name}
                >
                  Continuar
                </Button>
              </div>
            )}

            {step === 'choice' && (
              <div className="space-y-3">
                <button
                  onClick={() => setStep('building-address')}
                  className="flex w-full items-start gap-4 rounded-xl border-2 border-transparent bg-terracotta-50 p-4 text-left transition-colors hover:border-primary"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-lg text-white">
                    +
                  </span>
                  <div>
                    <p className="font-semibold">Criar o meu prédio</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Sou o primeiro a usar a Vera no meu edifício.
                    </p>
                  </div>
                </button>
                <button
                  onClick={() => setStep('join-building')}
                  className="flex w-full items-start gap-4 rounded-xl border-2 border-transparent bg-stone-50 p-4 text-left transition-colors hover:border-primary"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-stone-200 text-lg text-stone-600">
                    →
                  </span>
                  <div>
                    <p className="font-semibold">Tenho um código de convite</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Um vizinho partilhou um link ou código.
                    </p>
                  </div>
                </button>
                <button
                  onClick={() => setStep('profile')}
                  className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
                >
                  ← Voltar
                </button>
              </div>
            )}

            {step === 'building-address' && (
              <div className="space-y-4">
                <AddressAutocomplete
                  onSelect={(a) =>
                    setAddress((prev) => ({
                      ...prev,
                      street: a.street || prev.street,
                      number: a.number || prev.number,
                      postalCode: a.postalCode || prev.postalCode,
                      concelho: a.concelho || prev.concelho,
                      freguesia: a.freguesia || prev.freguesia,
                    }))
                  }
                />
                {!manualAddress && !address.street && (
                  <button
                    type="button"
                    onClick={() => setManualAddress(true)}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    Não encontra? Introduzir manualmente
                  </button>
                )}
                {(manualAddress || address.street) && (
                  <>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Rua *
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border px-3 py-2.5"
                    value={address.street}
                    onChange={(e) =>
                      setAddress({ ...address, street: e.target.value })
                    }
                    placeholder="Rua das Flores"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Número *
                    </label>
                    <input
                      type="text"
                      className="w-full rounded-md border px-3 py-2.5"
                      value={address.number}
                      onChange={(e) =>
                        setAddress({ ...address, number: e.target.value })
                      }
                      placeholder="123"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Porta / Lote
                    </label>
                    <input
                      type="text"
                      className="w-full rounded-md border px-3 py-2.5"
                      value={address.floor}
                      onChange={(e) =>
                        setAddress({ ...address, floor: e.target.value })
                      }
                      placeholder="Porta 2, Lote B..."
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Código postal *
                    </label>
                    <input
                      type="text"
                      className="w-full rounded-md border px-3 py-2.5"
                      value={address.postalCode}
                      onChange={(e) =>
                        setAddress({ ...address, postalCode: e.target.value })
                      }
                      placeholder="1000-001"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Concelho *
                    </label>
                    <input
                      type="text"
                      className="w-full rounded-md border px-3 py-2.5"
                      value={address.concelho}
                      onChange={(e) =>
                        setAddress({ ...address, concelho: e.target.value })
                      }
                      placeholder="Lisboa"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Freguesia
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border px-3 py-2.5"
                    value={address.freguesia}
                    onChange={(e) =>
                      setAddress({ ...address, freguesia: e.target.value })
                    }
                    placeholder="Santa Maria Maior"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Nome do prédio (opcional)
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border px-3 py-2.5"
                    value={address.name}
                    onChange={(e) =>
                      setAddress({ ...address, name: e.target.value })
                    }
                    placeholder="Edifício Aurora"
                  />
                </div>
                  </>
                )}
                <Button
                  className="w-full"
                  onClick={() => setStep('management-type')}
                  disabled={
                    !address.street || !address.number || !address.postalCode || !address.concelho
                  }
                >
                  Continuar
                </Button>
                <button
                  onClick={() => setStep('choice')}
                  className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
                >
                  ← Voltar
                </button>
              </div>
            )}

            {step === 'management-type' && (
              <div className="space-y-3">
                <button
                  onClick={() => {
                    setManagementType('empresa');
                    setStep('empresa');
                  }}
                  className={`flex w-full items-start gap-4 rounded-xl border-2 p-4 text-left transition-colors ${
                    managementType === 'empresa'
                      ? 'border-primary bg-terracotta-50'
                      : 'border-transparent bg-stone-50 hover:border-primary'
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-terracotta-100 text-terracotta-700">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>
                  </span>
                  <div>
                    <p className="font-semibold">Empresa de gestão externa</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      O condomínio é gerido por uma empresa profissional.
                    </p>
                  </div>
                </button>
                <button
                  onClick={() => {
                    setManagementType('condominos');
                    handleCreateBuilding();
                  }}
                  className="flex w-full items-start gap-4 rounded-xl border-2 border-transparent bg-stone-50 p-4 text-left transition-colors hover:border-primary"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-stone-200 text-stone-600">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  </span>
                  <div>
                    <p className="font-semibold">Gerido pelos condóminos</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Os próprios moradores administram o condomínio.
                    </p>
                  </div>
                </button>
                <button
                  onClick={() => setStep('building-address')}
                  className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
                >
                  ← Voltar
                </button>
              </div>
            )}

            {step === 'empresa' && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    NIF da empresa (opcional)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="w-full rounded-md border px-3 py-2.5"
                    value={empresa.empresaNif}
                    onChange={(e) =>
                      setEmpresa({ ...empresa, empresaNif: e.target.value })
                    }
                    placeholder="500 000 000"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Nome da empresa *
                  </label>
                  <CompanySearch
                    value={empresa.empresaName}
                    placeholder="Procure pelo nome ou NIF…"
                    onChange={(name) =>
                      setEmpresa((prev) => ({ ...prev, empresaName: name }))
                    }
                    onSelect={(c: Company) =>
                      setEmpresa((prev) => ({
                        ...prev,
                        empresaName: c.name,
                        empresaEmail: c.email || prev.empresaEmail,
                        empresaPhone: c.phone || prev.empresaPhone,
                      }))
                    }
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Escolha da lista — ou escreva, se não estiver lá.
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Email da empresa *
                  </label>
                  <input
                    type="email"
                    className="w-full rounded-md border px-3 py-2.5"
                    value={empresa.empresaEmail}
                    onChange={(e) =>
                      setEmpresa({ ...empresa, empresaEmail: e.target.value })
                    }
                    placeholder="geral@lojadocondominio.pt"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    A Vera vai enviar os emails formais para este endereço.
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Telefone da empresa
                  </label>
                  <input
                    type="tel"
                    className="w-full rounded-md border px-3 py-2.5"
                    value={empresa.empresaPhone}
                    onChange={(e) =>
                      setEmpresa({ ...empresa, empresaPhone: e.target.value })
                    }
                    placeholder="+351 21 000 0000"
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleCreateBuilding}
                  disabled={
                    loading || !empresa.empresaName || !empresa.empresaEmail
                  }
                >
                  {loading ? 'A criar...' : 'Criar prédio e começar'}
                </Button>
                <button
                  onClick={() => setStep('management-type')}
                  className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
                >
                  ← Voltar
                </button>
              </div>
            )}

            {step === 'join-building' && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Código de convite *
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border px-3 py-2.5"
                    value={join.inviteCode}
                    onChange={(e) =>
                      setJoin({ ...join, inviteCode: e.target.value })
                    }
                    placeholder="Cole o código que recebeu"
                  />
                </div>
                <hr />
                <p className="text-sm font-medium text-muted-foreground">
                  Os seus dados no prédio
                </p>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Fração
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border px-3 py-2.5"
                    value={join.fracao}
                    onChange={(e) =>
                      setJoin({ ...join, fracao: e.target.value })
                    }
                    placeholder="2º Esquerdo"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Tipo
                  </label>
                  <select
                    className="w-full rounded-md border px-3 py-2.5"
                    value={join.ownershipType}
                    onChange={(e) =>
                      setJoin({ ...join, ownershipType: e.target.value })
                    }
                  >
                    <option value="">Selecionar...</option>
                    <option value="proprietario">Proprietário</option>
                    <option value="inquilino">Inquilino</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Permilagem
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    className="w-full rounded-md border px-3 py-2.5"
                    value={join.permilagem}
                    onChange={(e) =>
                      setJoin({ ...join, permilagem: e.target.value })
                    }
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleJoinBuilding}
                  disabled={loading || !join.inviteCode}
                >
                  {loading ? 'A enviar pedido...' : 'Pedir adesão'}
                </Button>
                <button
                  onClick={() => setStep('choice')}
                  className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
                >
                  ← Voltar
                </button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
