const contourPaths = [
  "M20 160C56 54 178 24 272 72c91 46 132-22 244 16 88 30 94 132 21 177-74 46-108 128-213 101-91-24-128-4-210-63C54 261 1 219 20 160Z",
  "M53 164C86 80 180 57 255 94c77 38 117-13 207 17 70 23 78 102 19 139-63 40-92 105-176 84-74-19-106-5-170-51-53-38-98-77-82-119Z",
  "M89 168c27-62 96-80 153-53 60 29 94-7 159 15 53 18 59 74 13 103-49 31-72 81-136 65-58-15-84-5-132-39-41-29-68-60-57-91Z",
  "M125 172c21-41 66-54 105-36 43 20 70-1 112 14 35 12 39 49 8 69-34 21-52 55-94 44-40-10-58-3-90-26-28-20-49-42-41-65Z",
  "M159 176c15-23 40-31 63-21 27 12 44 2 67 11 18 7 20 25 4 37-19 13-31 31-54 25-23-6-34-2-51-15-17-12-38-23-29-37Z",
];

const projectNodes = [
  { x: 300, y: 92, label: "Philosophy" },
  { x: 416, y: 122, label: "Ethics" },
  { x: 498, y: 198, label: "Psychology" },
  { x: 462, y: 314, label: "Economics" },
  { x: 347, y: 365, label: "History" },
  { x: 218, y: 330, label: "Art" },
  { x: 146, y: 238, label: "Science" },
  { x: 190, y: 138, label: "Mathematics" },
];

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="arrow-icon">
      <path d="M4 16 16 4M7 4h9v9" />
    </svg>
  );
}

function Topography() {
  return (
    <div className="topography" aria-hidden="true">
      <svg viewBox="0 0 580 410" role="presentation">
        <g className="contour-lines">
          {contourPaths.map((path) => <path d={path} key={path} />)}
          <path d="M285 31v350M12 196h552" className="guide dashed" />
          <path d="M310 86 410 303M148 325h140" className="guide" />
          <circle cx="285" cy="196" r="7" />
          <circle cx="410" cy="303" r="5" />
          <circle cx="355" cy="185" r="4" />
        </g>
        <circle cx="455" cy="79" r="66" className="sun" style={{ fill: "#ef6434" }} />
      </svg>
    </div>
  );
}

function KnowledgeAtlas() {
  return (
    <div className="atlas" aria-label="Conceptual map of human knowledge">
      <div className="atlas-bar">
        <span className="window-dots" aria-hidden="true"><i /><i /><i /></span>
        <span>Sapiens Scientia</span>
        <span className="atlas-nav">Explore&nbsp;&nbsp;&nbsp; Map&nbsp;&nbsp;&nbsp; Collections</span>
      </div>
      <svg viewBox="0 0 640 440" role="img" aria-label="Knowledge fields connected in a constellation">
        <g className="atlas-rings">
          <circle cx="320" cy="220" r="62" />
          <circle cx="320" cy="220" r="120" />
          <circle cx="320" cy="220" r="174" />
          <path d="M320 46v348M146 220h348" />
        </g>
        <g className="atlas-links">
          {projectNodes.map((node, index) => {
            const next = projectNodes[(index + 1) % projectNodes.length];
            return <path key={node.label} d={`M${node.x} ${node.y}L${next.x} ${next.y}L320 220Z`} />;
          })}
        </g>
        <g className="atlas-center">
          <circle cx="320" cy="220" r="50" />
          <text x="320" y="215">Human</text>
          <text x="320" y="239">Knowledge</text>
        </g>
        {projectNodes.map((node) => (
          <g className="atlas-node" key={node.label} transform={`translate(${node.x} ${node.y})`}>
            <circle r="9" />
            <circle r="2" />
            <text y="-16">{node.label}</text>
          </g>
        ))}
      </svg>
      <div className="atlas-caption">Explore connections across disciplines, through time.</div>
    </div>
  );
}

const principles = [
  ["Tools should return time.", "The best systems disappear into a better day."],
  ["Curiosity is a practice.", "Follow the thread. Make the map. Leave a trail for others."],
  ["A life is also a design.", "Attention, health, work, and wonder belong in the same conversation."],
];

export default function Home() {
  return (
    <main>
      <section className="hero" id="top">
        <header className="site-header shell">
          <a className="brand" href="#top" aria-label="bnpndk, home">bnpndk</a>
          <nav aria-label="Primary navigation">
            <a href="#work">Work</a>
            <a href="#notes">Notes</a>
            <a href="#about">About</a>
          </nav>
        </header>

        <div className="hero-body shell">
          <div className="hero-copy">
            <h1>I make systems for a life fully lived.</h1>
            <p>Independent tools, research, and quiet experiments at the edge of technology and human flourishing.</p>
            <a className="text-link" href="#work">See what I’m building <span aria-hidden="true">↓</span></a>
          </div>
          <Topography />
        </div>
        <div className="location shell"><span aria-hidden="true" />Based in the middle of things.</div>
      </section>

      <section className="work-section paper" id="work">
        <div className="section-grid shell">
          <aside className="index-rail" aria-hidden="true"><span>01</span></aside>
          <div className="work-copy">
            <h2>Selected<br />work</h2>
            <p className="section-intro">Things I’ve made to understand the world—and make daily life feel more intentional.</p>
            <div className="project-copy">
              <h3>Sapiens Scientia</h3>
              <p>A living atlas of human knowledge. Built to make discovery feel less like searching and more like wandering with purpose.</p>
              <span className="meta">Research · Web · Ongoing</span>
              <a className="text-link" href="https://sapiensscientia.org" target="_blank" rel="noreferrer">Visit sapiensscientia.org <ArrowIcon /></a>
            </div>
          </div>
          <a className="atlas-link" href="https://sapiensscientia.org" target="_blank" rel="noreferrer" aria-label="Visit Sapiens Scientia">
            <KnowledgeAtlas />
          </a>
          <p className="process-note" id="notes"><span aria-hidden="true">✳</span>I’m interested in the space between knowing and doing: where information becomes understanding, and systems become habits.</p>
        </div>
      </section>

      <section className="beliefs" id="about">
        <div className="beliefs-inner shell">
          <div className="section-mark"><span>02</span><i /></div>
          <h2>A few things<br />I believe</h2>
          <div className="principles">
            {principles.map(([title, body], index) => (
              <article className="principle" key={title}>
                <span className="principle-number">{String(index + 1).padStart(2, "0")}.</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
          <div className="closing">
            <p>I’m building in public, slowly and with care.</p>
            <a className="text-link" href="mailto:hello@bnpndk.com">Say hello <ArrowIcon /></a>
          </div>
          <footer><span>bnpndk.com</span><span>Made with intention. Still becoming.</span></footer>
          <div className="corner-contour" aria-hidden="true">
            <svg viewBox="0 0 250 220">
              {[0,1,2,3,4].map((i) => <path key={i} d={`M${42-i*12} 0C${48-i*8} ${63+i*8},${117-i*5} ${58+i*14},${112-i*9} ${126+i*12}C${108-i*4} ${179+i*7},${195-i*5} ${162+i*9},${250-i*2} ${220-i*4}`} />)}
            </svg>
          </div>
        </div>
      </section>
    </main>
  );
}
