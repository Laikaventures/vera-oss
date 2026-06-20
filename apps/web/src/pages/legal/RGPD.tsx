import { Link } from 'react-router-dom';

export default function RGPD() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 md:px-8">
      <Link to="/" className="text-sm text-muted-foreground hover:underline">
        &larr; Voltar
      </Link>
      <h1 className="mt-6 text-3xl font-bold">Conformidade RGPD</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Última atualização: 30 de maio de 2026
      </p>

      <div className="mt-8 space-y-6 text-[15px] leading-[1.7] text-muted-foreground">
        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">Compromisso com a proteção de dados</h2>
          <p>
            A Vera está comprometida com o cumprimento integral do Regulamento Geral sobre a
            Proteção de Dados (RGPD — Regulamento (UE) 2016/679) e da Lei n.º 58/2019 de
            proteção de dados pessoais portuguesa.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">Princípios que seguimos</h2>
          <ul className="mt-2 space-y-3">
            <li>
              <strong className="text-foreground">Minimização de dados</strong> — Recolhemos
              apenas os dados estritamente necessários para o funcionamento da plataforma.
            </li>
            <li>
              <strong className="text-foreground">Transparência</strong> — Informamos claramente
              que dados recolhemos, porquê e como são utilizados. O rastreio de emails é
              comunicado ao destinatário.
            </li>
            <li>
              <strong className="text-foreground">Limitação da finalidade</strong> — Os dados
              são utilizados exclusivamente para gestão de ocorrências no condomínio.
            </li>
            <li>
              <strong className="text-foreground">Segurança</strong> — Os dados são armazenados
              em infraestrutura segura com encriptação em trânsito e em repouso.
            </li>
            <li>
              <strong className="text-foreground">Direitos dos titulares</strong> — Garantimos
              o exercício de todos os direitos previstos no RGPD.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">Subprocessadores</h2>
          <p>Utilizamos os seguintes subprocessadores de dados:</p>
          <div className="mt-3 overflow-hidden rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="p-3 text-left font-semibold text-foreground">Serviço</th>
                  <th className="p-3 text-left font-semibold text-foreground">Finalidade</th>
                  <th className="p-3 text-left font-semibold text-foreground">Localização</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="p-3">Clerk</td>
                  <td className="p-3">Autenticação</td>
                  <td className="p-3">EUA (SCCs)</td>
                </tr>
                <tr className="border-b">
                  <td className="p-3">DigitalOcean</td>
                  <td className="p-3">Alojamento e base de dados</td>
                  <td className="p-3">UE (Frankfurt)</td>
                </tr>
                <tr className="border-b">
                  <td className="p-3">Resend</td>
                  <td className="p-3">Envio de emails</td>
                  <td className="p-3">EUA (SCCs)</td>
                </tr>
                <tr className="border-b">
                  <td className="p-3">Twilio</td>
                  <td className="p-3">Mensagens WhatsApp</td>
                  <td className="p-3">EUA (SCCs)</td>
                </tr>
                <tr>
                  <td className="p-3">Google (Gemini)</td>
                  <td className="p-3">Processamento de linguagem</td>
                  <td className="p-3">UE</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm">
            SCCs = Standard Contractual Clauses, mecanismo aprovado pela Comissão Europeia
            para transferências internacionais de dados.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">Exercício de direitos</h2>
          <p>
            Para exercer qualquer direito previsto no RGPD (acesso, retificação, eliminação,
            portabilidade, oposição ou limitação do tratamento), contacte o nosso Encarregado
            de Proteção de Dados:
          </p>
          <p className="mt-2">
            <a href="mailto:rgpd@verasolves.ai" className="text-primary hover:underline">
              rgpd@verasolves.ai
            </a>
          </p>
          <p className="mt-2">
            Comprometemo-nos a responder no prazo de 30 dias, conforme estipulado pelo RGPD.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">Autoridade de controlo</h2>
          <p>
            Caso considere que os seus dados não estão a ser tratados de forma adequada,
            pode apresentar reclamação à Comissão Nacional de Proteção de Dados (CNPD):
          </p>
          <p className="mt-2">
            CNPD — Rua de São Bento, n.º 148, 3.º, 1200-821 Lisboa
          </p>
        </section>
      </div>
    </div>
  );
}
