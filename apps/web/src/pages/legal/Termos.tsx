import { Link } from 'react-router-dom';

export default function Termos() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 md:px-8">
      <Link to="/" className="text-sm text-muted-foreground hover:underline">
        &larr; Voltar
      </Link>
      <h1 className="mt-6 text-3xl font-bold">Termos de Serviço</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Última atualização: 30 de maio de 2026
      </p>

      <div className="mt-8 space-y-6 text-[15px] leading-[1.7] text-muted-foreground">
        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">1. Aceitação dos termos</h2>
          <p>
            Ao utilizar a plataforma Vera, o utilizador aceita os presentes Termos de Serviço.
            Se não concordar com algum dos termos, não deverá utilizar a plataforma.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">2. Descrição do serviço</h2>
          <p>
            A Vera é uma plataforma que permite aos condóminos reportar ocorrências no edifício,
            gerar comunicações formais para a empresa de gestão de condomínio, acompanhar o
            estado de resolução e manter um histórico completo de todas as interações.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">3. Contas de utilizador</h2>
          <p>
            Cada utilizador é responsável por manter a confidencialidade das suas credenciais
            de acesso. O utilizador compromete-se a fornecer informações verdadeiras e
            atualizadas no seu perfil.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">4. Utilização aceitável</h2>
          <p>O utilizador compromete-se a não:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Utilizar a plataforma para fins ilegais ou não autorizados</li>
            <li>Reportar ocorrências falsas ou enganosas</li>
            <li>Assediar, ameaçar ou difamar outros utilizadores ou a empresa de gestão</li>
            <li>Tentar aceder a contas ou dados de outros utilizadores</li>
            <li>Utilizar a plataforma para enviar spam ou conteúdo não solicitado</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">5. Emails gerados por IA</h2>
          <p>
            Os emails gerados pela Vera utilizam inteligência artificial para redigir
            comunicações formais. O representante do condomínio tem a responsabilidade de
            rever e aprovar cada email antes do envio. A Vera não se responsabiliza pelo
            conteúdo de emails enviados sem revisão adequada.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">6. Plano gratuito e plano pago</h2>
          <p>
            O plano gratuito permite a utilização limitada da plataforma. O plano Pro é
            faturado a €2 por fração por mês. O pagamento é da responsabilidade do condomínio,
            tipicamente aprovado em assembleia de condóminos e incluído no orçamento anual.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">7. Disponibilidade</h2>
          <p>
            A Vera faz os possíveis para manter a plataforma disponível 24/7, mas não garante
            disponibilidade ininterrupta. Poderão ocorrer interrupções para manutenção ou
            por motivos de força maior.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">8. Limitação de responsabilidade</h2>
          <p>
            A Vera é uma ferramenta de comunicação e acompanhamento. Não substitui assessoria
            jurídica nem garante a resolução de ocorrências por parte da empresa de gestão.
            A Vera não é responsável por danos resultantes de atrasos ou falhas na resolução
            de problemas no edifício.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">9. Alterações aos termos</h2>
          <p>
            A Vera reserva-se o direito de alterar estes termos a qualquer momento. Os
            utilizadores serão notificados de alterações significativas por email.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">10. Lei aplicável</h2>
          <p>
            Estes termos são regidos pela lei portuguesa. Para a resolução de litígios é
            competente o foro da comarca de Lisboa.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">11. Contacto</h2>
          <p>
            Para questões sobre estes termos, contacte{' '}
            <a href="mailto:legal@verasolves.ai" className="text-primary hover:underline">
              legal@verasolves.ai
            </a>.
          </p>
        </section>
      </div>
    </div>
  );
}
