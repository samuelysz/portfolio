import { useEffect, useRef } from "react";
import { vars } from "@/lib/vars";

// Telas do Metrôpick: um print por tema do portfólio (claro no papel, escuro na tela)
const telas = [
  {
    id: "inicio",
    nome: "Início",
    nota: "O treino do dia",
    alt: "Tela Início do Metrôpick: card laranja com o Pick, “Bora tocar?”, o primeiro exercício com recorde de 100 BPM e a semana de treino",
  },
  {
    id: "treino",
    nome: "Treino",
    nota: "BPM, recorde, Limpo e Travei",
    alt: "Tela Treino do Metrôpick: botão giratório marcando 100 BPM, subdivisões de 1 a 8 notas por tempo e os botões Travei, tocar e Limpo",
  },
  {
    id: "progresso",
    nome: "Progresso",
    nota: "A evolução do BPM",
    alt: "Tela Progresso do Metrôpick: gráfico do BPM em 30 dias até o recorde de 100, com o ponto onde travou marcado",
  },
];

const decisoes = [
  { titulo: "Legível a um metro", texto: "Números e botões grandes, para usar com o celular no suporte e a palheta na mão." },
  { titulo: "Tocar já é anotar", texto: "O recorde aparece no próprio botão de BPM. Não existe formulário de treino." },
  { titulo: "Funciona sem internet", texto: "Tudo fica salvo no aparelho e sincroniza quando a conexão volta." },
];

const tecnologias = ["React Native", "Expo", "TypeScript", "Supabase", "SQLite", "Jest", "UX/UI"];

// Metrônomo: centros dos picos no viewBox (0–1000) e a posição deles em %
const PICOS = [100, 320, 540, 760];

// Desenho parado da linha (sem JavaScript ou com movimento reduzido)
const LINHA_PARADA =
  "M0 38" +
  PICOS.map((c) => ` H${c - 22} C${c - 11} 38 ${c - 7} 5 ${c} 5 C${c + 7} 5 ${c + 11} 38 ${c + 22} 38`).join("") +
  " H1000";

function StatusBar() {
  return (
    <div className="vitrine_status" aria-hidden="true">
      <span>9:41</span>
      <span className="vitrine_ilha"></span>
      <span className="vitrine_status-icones">
        <svg viewBox="0 0 18 12">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg viewBox="0 0 16 12">
          <path d="M8 2.6c2.5 0 4.8 1 6.5 2.6l1.3-1.4A11.2 11.2 0 0 0 8 .6 11.2 11.2 0 0 0 .2 3.8l1.3 1.4A9.3 9.3 0 0 1 8 2.6Zm0 3.6c1.5 0 2.9.6 4 1.6l1.3-1.4A7.6 7.6 0 0 0 8 4.2a7.6 7.6 0 0 0-5.3 2.2L4 7.8a5.7 5.7 0 0 1 4-1.6Zm0 3.4c.6 0 1.2.2 1.6.6L8 12 6.4 10.2c.4-.4 1-.6 1.6-.6Z" />
        </svg>
        <svg className="vitrine_bateria" viewBox="0 0 27 13">
          <rect x="0.5" y="0.5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" strokeOpacity=".4" />
          <rect x="2.5" y="2.5" width="17" height="8" rx="2" />
          <path d="M25 4.5v4c.8-.3 1.5-1.1 1.5-2s-.7-1.7-1.5-2Z" fillOpacity=".4" />
        </svg>
      </span>
    </div>
  );
}

// Uma onda corre pela linha a 100 BPM (um pico a cada 0,6 s). Ao alcançar
// um pico, ele salta como uma mola e solta um anel em volta.
function useMetronomo() {
  const caixaRef = useRef<HTMLDivElement>(null);
  const linhaRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const caixa = caixaRef.current;
    const linha = linhaRef.current;
    if (!caixa || !linha) return;
    if (!("IntersectionObserver" in window)) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const pontos = Array.from(caixa.querySelectorAll<HTMLElement>(".vitrine_impactos span"));
    const BASE = 38, ALTURA = 33, LARGURA = 9;   // pico: de 38 até 5
    const ONDA_ALT = 13, ONDA_LARG = 26;         // a onda que corre
    const VEL = 220 / 0.6;                       // 220 unidades por tempo de 0,6 s
    const INICIO = -120, FIM = 1120;             // a onda entra e sai da tela
    const idade = PICOS.map(() => 9);
    let ultimoX = INICIO;
    let t0: number | null = null;
    let anterior: number | null = null;
    let quadro = 0;
    let rodando = false;

    const g = (x: number, c: number, larg: number) => {
      const d = (x - c) / larg;
      return Math.exp(-d * d);
    };

    const bate = (i: number) => {
      idade[i] = 0;
      const p = pontos[i];
      p.classList.remove("impacto");
      void p.offsetWidth; // reinicia a animação do anel
      p.classList.add("impacto");
    };

    const desenha = (agora: number) => {
      if (t0 === null) t0 = agora;
      const dt = Math.min(0.05, (agora - (anterior ?? agora)) / 1000);
      anterior = agora;

      const x = INICIO + (((agora - t0) / 1000) * VEL) % (FIM - INICIO);
      if (x < ultimoX) ultimoX = INICIO; // recomeçou o compasso
      PICOS.forEach((c, i) => {
        if (ultimoX < c && x >= c) bate(i);
      });
      ultimoX = x;

      // mola amortecida: o pico passa do ponto, volta e assenta
      const salto = idade.map((_, i) => {
        idade[i] += dt;
        return 7 * Math.exp(-idade[i] * 7) * Math.cos(idade[i] * 30);
      });

      let d = "";
      for (let px = 0; px <= 1000; px += 2) {
        let y = 0;
        PICOS.forEach((c, i) => {
          y = Math.max(y, (ALTURA + salto[i]) * g(px, c, LARGURA));
        });
        y = Math.max(y, ONDA_ALT * g(px, x, ONDA_LARG));
        d += (px ? " L" : "M") + px + " " + (BASE - y).toFixed(2);
      }
      linha.setAttribute("d", d);

      // o anel acompanha o topo do pico
      const escala = caixa.clientHeight / 40;
      pontos.forEach((p, i) => p.style.setProperty("--sobe", (-salto[i] * escala).toFixed(2) + "px"));

      if (rodando) quadro = requestAnimationFrame(desenha);
    };

    // só anima enquanto a linha está na tela
    const observador = new IntersectionObserver(([entrada]) => {
      if (entrada.isIntersecting && !rodando) {
        rodando = true;
        anterior = null;
        quadro = requestAnimationFrame(desenha);
      } else if (!entrada.isIntersecting) {
        rodando = false;
        cancelAnimationFrame(quadro);
      }
    });
    observador.observe(caixa);

    return () => {
      rodando = false;
      cancelAnimationFrame(quadro);
      observador.disconnect();
    };
  }, []);

  return { caixaRef, linhaRef };
}

export function Projetos() {
  const { caixaRef, linhaRef } = useMetronomo();

  return (
    <section className="secao vitrine" id="projetos" aria-labelledby="titulo-projetos">
      <div className="secao_cabeca">
        <h2 className="secao_titulo" id="titulo-projetos">Projetos</h2>
        <p className="secao_texto">
          Além do trabalho para clientes, crio produtos do zero. O <strong>Metrôpick</strong> é um app que{" "}
          <strong>desenhei e programei sozinho</strong>, da ideia à última tela.
        </p>
      </div>

      <article className="vitrine_destaque">
        <div className="vitrine_info">
          <div className="vitrine_nome">
            <img className="vitrine_icone" src="./img/metropick/icone.png" alt="" width="1024" height="1024" />
            <h3 className="vitrine_titulo">Metrôpick</h3>
          </div>
          <p className="vitrine_papel">
            <span>App para guitarristas</span> · <span>2026</span> · <span>Design e código</span>
          </p>
          <p className="vitrine_texto">
            Metrônomo, afinador e registro de progresso num app só, sem anúncios. No fim de cada exercício, o guitarrista
            toca em <strong>Limpo</strong> ou <strong>Travei</strong>, e o app guarda o BPM, mostra o recorde e desenha a
            evolução.
          </p>

          <ul className="vitrine_decisoes">
            {decisoes.map((d) => (
              <li key={d.titulo}>
                <strong>{d.titulo}</strong>
                <p>{d.texto}</p>
              </li>
            ))}
          </ul>

          <ul className="etiquetas">
            {tecnologias.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>

          <div className="vitrine_links">
            <a className="vitrine_link" href="mailto:samueel.dev@gmail.com?subject=C%C3%B3digo%20do%20Metr%C3%B4pick">
              Pedir acesso ao código
            </a>
            <span className="vitrine_em-breve">Vídeo em breve</span>
          </div>
          <p className="vitrine_direitos">
            © 2026 Samuel Souza. Todos os direitos reservados.
            <br />
            Design, código e personagem do Metrôpick.
          </p>
        </div>

        <figure className="vitrine_palco" aria-label="Telas do Metrôpick">
          <div className="vitrine_aparelhos">
            {telas.map((t) => (
              <div className="vitrine_celular" key={t.id}>
                <div className="vitrine_tela">
                  <StatusBar />
                  <img className="vitrine_print-escuro" src={`./img/metropick/${t.id}-escuro.jpg`} alt={t.alt} width="540" height="1058" loading="lazy" />
                  <img className="vitrine_print-claro" src={`./img/metropick/${t.id}-claro.jpg`} alt={t.alt} width="540" height="1050" loading="lazy" />
                </div>
              </div>
            ))}
          </div>

          <div className="vitrine_metronomo" ref={caixaRef} aria-hidden="true">
            <svg viewBox="0 0 1000 40" preserveAspectRatio="none">
              <path ref={linhaRef} d={LINHA_PARADA} />
            </svg>
            <span className="vitrine_leitura">100 BPM · 4/4</span>
            <div className="vitrine_impactos">
              {PICOS.map((c) => (
                <span key={c} style={vars({ "--x": c / 10 + "%" })}></span>
              ))}
            </div>
          </div>

          <div className="vitrine_notas">
            {telas.map((t) => (
              <p className="vitrine_nota" key={t.id}>
                <strong>{t.nome}</strong>
                <span>{t.nota}</span>
              </p>
            ))}
          </div>
        </figure>
      </article>
    </section>
  );
}
