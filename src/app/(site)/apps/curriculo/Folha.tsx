import type { Curriculo } from "@/lib/curriculo";

/** Folha A4 do currículo, nos 4 modelos. É ela que vira PDF (impressão do navegador). */

const periodo = (ini: string, fim: string, atual?: boolean) => [ini, atual ? "atual" : fim].filter(Boolean).join(" – ");

function Contato({ c }: { c: Curriculo }) {
  const itens = [c.cidade, c.telefone, c.email, c.linkedin].filter(Boolean);
  if (!itens.length) return null;
  return (
    <ul className="cv-contato">
      {itens.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  );
}

function Resumo({ c }: { c: Curriculo }) {
  if (!c.resumo.trim()) return null;
  return (
    <section className="cv-sec">
      <h2>Resumo</h2>
      <p>{c.resumo}</p>
    </section>
  );
}

function Experiencias({ c }: { c: Curriculo }) {
  const lista = c.semExperiencia ? [] : c.experiencias.filter((e) => e.cargo || e.empresa);
  if (!lista.length) return null;
  return (
    <section className="cv-sec">
      <h2>Experiência</h2>
      {lista.map((e) => (
        <div className="cv-item" key={e.id}>
          <div className="cv-item-topo">
            <h3>
              {e.cargo}
              {e.empresa && <span className="cv-empresa"> · {e.empresa}</span>}
            </h3>
            <span className="cv-data">{periodo(e.inicio, e.fim, e.atual)}</span>
          </div>
          {e.topicos.length > 0 ? (
            <ul>
              {e.topicos.filter(Boolean).map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          ) : (
            e.descricao && <p>{e.descricao}</p>
          )}
        </div>
      ))}
    </section>
  );
}

function Formacao({ c }: { c: Curriculo }) {
  const lista = c.formacoes.filter((f) => f.curso || f.instituicao);
  if (!lista.length) return null;
  return (
    <section className="cv-sec">
      <h2>Formação</h2>
      {lista.map((f) => (
        <div className="cv-item" key={f.id}>
          <div className="cv-item-topo">
            <h3>
              {f.curso}
              {f.instituicao && <span className="cv-empresa"> · {f.instituicao}</span>}
            </h3>
            <span className="cv-data">{f.situacao === "Completo" ? f.conclusao : [f.situacao, f.conclusao && `previsão ${f.conclusao}`].filter(Boolean).join(", ")}</span>
          </div>
        </div>
      ))}
    </section>
  );
}

function Cursos({ c }: { c: Curriculo }) {
  const lista = c.cursos.filter((x) => x.nome);
  if (!lista.length) return null;
  return (
    <section className="cv-sec">
      <h2>Cursos</h2>
      <ul className="cv-lista-simples">
        {lista.map((x) => (
          <li key={x.id}>
            <b>{x.nome}</b>
            {[x.instituicao, x.ano].filter(Boolean).length > 0 && <span> · {[x.instituicao, x.ano].filter(Boolean).join(", ")}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Habilidades({ c, chips }: { c: Curriculo; chips?: boolean }) {
  if (!c.habilidades.length) return null;
  return (
    <section className="cv-sec">
      <h2>Habilidades</h2>
      {chips ? (
        <ul className="cv-chips">
          {c.habilidades.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      ) : (
        <p>{c.habilidades.join(" · ")}</p>
      )}
    </section>
  );
}

function Idiomas({ c }: { c: Curriculo }) {
  const lista = c.idiomas.filter((i) => i.idioma);
  if (!lista.length) return null;
  return (
    <section className="cv-sec">
      <h2>Idiomas</h2>
      <ul className="cv-lista-simples">
        {lista.map((i) => (
          <li key={i.id}>
            <b>{i.idioma}</b>
            {i.nivel && <span> · {i.nivel}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Nome({ c }: { c: Curriculo }) {
  return (
    <div className="cv-nome">
      <h1>{c.nome || "Seu nome"}</h1>
      {c.vaga && <p className="cv-cargo">{c.vaga}</p>}
    </div>
  );
}

export function Folha({ c }: { c: Curriculo }) {
  const estilo = { "--cv-cor": c.cor } as React.CSSProperties;
  const classe = `cv-folha cv-${c.modelo}`;

  if (c.modelo === "moderno") {
    return (
      <div className={classe} style={estilo}>
        <aside className="cv-lado">
          {c.foto && <img className="cv-foto" src={c.foto} alt="" />}
          <Nome c={c} />
          <section className="cv-sec">
            <h2>Contato</h2>
            <Contato c={c} />
          </section>
          <Habilidades c={c} />
          <Idiomas c={c} />
        </aside>
        <div className="cv-principal">
          <Resumo c={c} />
          <Experiencias c={c} />
          <Formacao c={c} />
          <Cursos c={c} />
        </div>
      </div>
    );
  }

  if (c.modelo === "executivo") {
    return (
      <div className={classe} style={estilo}>
        <header className="cv-faixa">
          {c.foto && <img className="cv-foto" src={c.foto} alt="" />}
          <Nome c={c} />
          <Contato c={c} />
        </header>
        <div className="cv-corpo">
          <Resumo c={c} />
          <Experiencias c={c} />
          <div className="cv-duas">
            <div>
              <Formacao c={c} />
              <Cursos c={c} />
            </div>
            <div>
              <Habilidades c={c} chips />
              <Idiomas c={c} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // clássico e minimalista: uma coluna
  return (
    <div className={classe} style={estilo}>
      <header className="cv-topo">
        {c.foto && <img className="cv-foto" src={c.foto} alt="" />}
        <Nome c={c} />
        <Contato c={c} />
      </header>
      <Resumo c={c} />
      <Experiencias c={c} />
      <Formacao c={c} />
      <Cursos c={c} />
      <Habilidades c={c} chips={c.modelo === "minimalista"} />
      <Idiomas c={c} />
    </div>
  );
}
