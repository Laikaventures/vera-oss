import { Link } from 'react-router-dom';

export default function Privacidade() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 md:px-8">
      <Link to="/" className="text-sm text-muted-foreground hover:underline">
        &larr; Voltar
      </Link>
      <h1 className="mt-6 text-3xl font-bold">Política de Privacidade</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Última atualização: 30 de maio de 2026
      </p>

      <div className="mt-8 space-y-6 text-[15px] leading-[1.7] text-muted-foreground">
        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">1. Responsável pelo tratamento</h2>
          <p>
            A Vera é uma plataforma de gestão de ocorrências em condomínios. O responsável pelo
            tratamento dos dados pessoais é o titular da plataforma, contactável através do
            email <a href="mailto:privacidade@verasolves.ai" className="text-primary hover:underline">privacidade@verasolves.ai</a>.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">2. Dados que recolhemos</h2>
          <p>Recolhemos os seguintes dados pessoais:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Nome, email e telefone (fornecidos pelo utilizador no perfil)</li>
            <li>Fração, permilagem e tipo de propriedade (proprietário/inquilino)</li>
            <li>Conteúdo das ocorrências reportadas (texto e fotografias)</li>
            <li>Dados de autenticação (geridos pelo Clerk)</li>
            <li>Dados de entrega e leitura de emails enviados à empresa de gestão</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">3. Finalidade do tratamento</h2>
          <p>Os dados são tratados para:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Gestão de ocorrências no condomínio</li>
            <li>Comunicação formal com a empresa de gestão</li>
            <li>Acompanhamento do estado de resolução das ocorrências</li>
            <li>Notificações aos condóminos sobre atualizações</li>
            <li>Geração de estatísticas agregadas para a assembleia de condóminos</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">4. Base legal</h2>
          <p>
            O tratamento dos dados baseia-se no consentimento do utilizador (artigo 6.º, n.º 1,
            alínea a) do RGPD) e no interesse legítimo da gestão eficiente do condomínio
            (artigo 6.º, n.º 1, alínea f) do RGPD).
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">5. Rastreio de emails</h2>
          <p>
            Os emails enviados à empresa de gestão incluem tecnologia de rastreio de entrega e
            leitura. A empresa de gestão é informada desta prática através de uma nota incluída
            no rodapé de cada email: "Os dados de entrega e leitura são registados."
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">6. Partilha de dados</h2>
          <p>Os dados são partilhados com:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Clerk (autenticação)</li>
            <li>Resend (envio de emails)</li>
            <li>Twilio (mensagens WhatsApp)</li>
            <li>Google Gemini (processamento de linguagem natural)</li>
            <li>DigitalOcean (alojamento e armazenamento)</li>
          </ul>
          <p className="mt-2">
            Não vendemos nem partilhamos dados com terceiros para fins de marketing.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">7. Retenção de dados</h2>
          <p>
            Os dados são conservados enquanto a conta do utilizador estiver ativa e o condomínio
            utilizar a plataforma. Após eliminação da conta, os dados são apagados num prazo de
            30 dias, exceto quando a sua conservação seja necessária para cumprimento de obrigações
            legais.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">8. Direitos do titular</h2>
          <p>Nos termos do RGPD, o utilizador tem direito a:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Aceder aos seus dados pessoais</li>
            <li>Retificar dados incorretos</li>
            <li>Solicitar a eliminação dos dados</li>
            <li>Limitar o tratamento</li>
            <li>Portabilidade dos dados</li>
            <li>Opor-se ao tratamento</li>
            <li>Apresentar reclamação à CNPD</li>
          </ul>
          <p className="mt-2">
            Para exercer estes direitos, contacte{' '}
            <a href="mailto:privacidade@verasolves.ai" className="text-primary hover:underline">
              privacidade@verasolves.ai
            </a>.
          </p>
        </section>
      </div>
    </div>
  );
}
