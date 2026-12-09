import React, { useEffect, useRef, useState } from 'react';

const INITIAL_NAMES = ['Jorge', 'Liz', 'Megan', 'kory', 'Tristán', 'mateo', 'Isaías', 'Daniel', 'Anahí', 'Liliana', 'mariana'];

function keyName(value) {
  return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
}

async function requestJson(url, options) {
  const response = await fetch(url, options);
  let result;
  try { result = await response.json(); } catch { throw new Error('El servicio todavía no está conectado.'); }
  if (!response.ok) throw new Error(result.error || 'No se pudo completar la solicitud.');
  return result;
}

function Step({ number, children }) {
  return <div className="step"><span>{number}</span>{children}</div>;
}

function Header() {
  return <header className="topbar">
    <div className="brand"><span className="brand-icon" aria-hidden="true">✦</span><span>Una sorpresa para compartir</span></div>
    <div className="season">Edición navideña <span aria-hidden="true">· 2026</span></div>
  </header>;
}

function Footer() {
  return <p className="footer">Hecho para compartir momentos bonitos <span aria-hidden="true">✦</span></p>;
}

function Home({ hasDraw, loading, onStart }) {
  return <section className="screen active" aria-labelledby="home-title">
    <div className="hero">
      <div className="hero-copy">
        <div className="eyebrow">Una tradición para celebrar</div>
        <h1 id="home-title">Intercambio<br />de regalos</h1>
        <p>Un detalle, una sorpresa y mucha alegría. Organicen el sorteo y descubran en privado a quién le toca regalar a cada quien.</p>
        <button className="primary" onClick={onStart} disabled={loading}>{loading ? 'Conectando…' : hasDraw ? 'Consultar asignación' : 'Comenzar'} <span aria-hidden="true">→</span></button>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="orbit" /><span className="gift-star one">✦</span><span className="gift-star two">✧</span>
        <div className="gift"><div className="bow" /></div>
      </div>
    </div>
    <Footer />
  </section>;
}

function Setup({ names, setNames, draw, onCreate }) {
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  const count = names.length;

  function updateName(index, value) {
    setNames(current => current.map((name, i) => i === index ? value : name));
    setError('');
  }

  function addParticipant(event) {
    event.preventDefault();
    const value = newName.trim();
    if (!value) { setError('Escribe un nombre para agregar.'); return; }
    const duplicate = names.find(name => keyName(name) === keyName(value));
    if (duplicate) { setError(`“${duplicate}” ya está en la lista. Si son dos personas distintas, añade un apellido o apodo.`); return; }
    setNames(current => [...current, value]);
    setNewName(''); setError('');
  }

  function requestDraw() {
    const cleaned = names.map(name => name.trim());
    if (cleaned.some(name => !name)) { setError('Completa o quita los nombres vacíos antes de continuar.'); return; }
    if (cleaned.length < 2) { setError('Agrega al menos 2 participantes para crear el sorteo.'); return; }
    const seen = new Set();
    for (const name of cleaned) {
      const key = keyName(name);
      if (seen.has(key)) { setError(`“${name}” aparece más de una vez. Añade un apellido o apodo para distinguir a cada persona.`); return; }
      seen.add(key);
    }
    setNames(cleaned);
    setError('');
    onCreate(cleaned);
  }

  return <section className="screen active" aria-labelledby="setup-title">
    <div className="section-heading"><div><Step number="1">Preparar el sorteo</Step><h1 id="setup-title">¿Quiénes participan?</h1><p>Revisa los nombres y personaliza la lista antes de hacer el sorteo.</p></div></div>
    <div className="panel">
      <div className="list-top"><strong>Lista de participantes</strong><span className="count">{count} {count === 1 ? 'persona' : 'personas'}</span></div>
      <ol className="participants" aria-label="Participantes">
        {names.map((name, index) => <li className="participant" key={`participant-${index}`}>
          <span className="participant-index">{String(index + 1).padStart(2, '0')}</span>
          <input value={name} maxLength={50} autoComplete="off" aria-label={`Nombre de participante ${index + 1}`} onChange={event => updateName(index, event.target.value)} />
          <button type="button" className="icon-button" aria-label={`Quitar a ${name || `participante ${index + 1}`}`} title="Quitar participante" onClick={() => { setNames(current => current.filter((_, i) => i !== index)); setError(''); }}>×</button>
        </li>)}
      </ol>
      <form className="add-row" onSubmit={addParticipant}>
        <label className="sr-only" htmlFor="newName">Nombre de la nueva persona</label>
        <input id="newName" value={newName} maxLength={50} autoComplete="off" placeholder="Escribe un nombre para agregar…" onChange={event => setNewName(event.target.value)} />
        <button className="secondary" type="submit"><span aria-hidden="true">＋</span> Agregar</button>
      </form>
      <p className="form-error" role="status" aria-live="polite">{error}</p>
      <div className="panel-footer"><p className="hint">Necesitan al menos 2 personas. Si comparten nombre, agrega un apellido o apodo para distinguirlas.</p><button className="primary" onClick={requestDraw}>{draw ? 'Ir a consultar' : 'Revisar y crear sorteo'} <span aria-hidden="true">→</span></button></div>
    </div>
  </section>;
}

function ConfirmDialog({ open, names, error, saving, onCancel, onConfirm }) {
  const dialogRef = useRef(null);
  const [code, setCode] = useState('');
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) { setCode(''); dialog.showModal(); }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return <dialog ref={dialogRef} aria-labelledby="confirmTitle" onCancel={onCancel}>
    <div className="dialog-content">
      <Step number="✦">Un momento antes del sorteo</Step>
      <h2 id="confirmTitle">¿Lista la lista?</h2>
      <p>Confirma que todos los nombres estén escritos como quieren aparecer. Una vez creado, el sorteo quedará fijo y consultar un resultado no cambiará ninguna asignación.</p>
      <div className="review-count">{names.length} participantes: {names.join(' · ')}</div>
      <p className="small-note">Cada persona regalará a una persona distinta y todas recibirán exactamente un regalo.</p>
      <label className="organizer-label" htmlFor="organizerCode">Código de organización</label>
      <input id="organizerCode" className="lookup-input" type="password" autoComplete="current-password" value={code} onChange={event => setCode(event.target.value)} placeholder="El código configurado en Cloudflare" />
      <p className="small-note">Este código lo configura la persona organizadora en Cloudflare y no se guarda en la base de datos.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="dialog-actions"><button className="secondary" onClick={onCancel} disabled={saving}>Seguir revisando</button><button className="primary" onClick={() => onConfirm(code)} disabled={saving || !code}>{saving ? 'Creando…' : 'Crear sorteo'}</button></div>
    </div>
  </dialog>;
}

function Lookup({ draw }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState('');
  const [recipient, setRecipient] = useState('');
  const [loading, setLoading] = useState(false);

  function findParticipant(event) {
    event.preventDefault();
    setRecipient(''); setPending(''); setError('');
    const participant = draw.names.find(candidate => keyName(candidate) === keyName(name));
    if (!participant) { setError('No encontramos ese nombre. Revisa cómo está escrito e inténtalo de nuevo.'); return; }
    setPending(participant);
  }

  async function reveal() {
    setLoading(true); setError('');
    try {
      const result = await requestJson('/api/lookup', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: pending }),
      });
      if (!result.found) throw new Error('No encontramos ese nombre. Revisa cómo está escrito e inténtalo de nuevo.');
      setRecipient(result.recipient); setPending('');
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }

  return <section className="screen active" aria-labelledby="lookup-title">
    <div className="section-heading"><div><Step number="2">Tu sorpresa</Step><h1 id="lookup-title">Descubre tu asignación</h1><p>Escribe tu nombre para consultar a quién le toca recibir tu regalo.</p></div></div>
    <div className="lookup-wrap">
      <div className="panel lookup-panel">
        <form onSubmit={findParticipant}>
          <label htmlFor="lookupName">Tu nombre</label>
          <div className="lookup-form"><input className="lookup-input" id="lookupName" value={name} maxLength={50} list="participant-options" autoComplete="off" placeholder="Por ejemplo, Jorge" required onChange={event => { setName(event.target.value); setError(''); }} /><datalist id="participant-options">{draw.names.map(person => <option value={person} key={person} />)}</datalist><button className="primary" type="submit">Descubrir a quién te toca <span aria-hidden="true">→</span></button></div>
        </form>
        <p className="status" role="status" aria-live="polite">{error}</p>
        {pending && !recipient && <div className="safety"><strong>Antes de descubrirlo…</strong><p>Asegúrate de que nadie más esté mirando la pantalla. Tu asignación es una sorpresa.</p><button className="primary" disabled={loading} onClick={reveal}>{loading ? 'Consultando…' : 'Sí, estoy a solas. Ver mi asignación'}</button></div>}
        {recipient && <div className="result-card" aria-live="polite"><span className="result-label">Te toca preparar un regalo para…</span><strong className="recipient">{recipient}</strong><p>¡Que comience la magia de regalar! ✦</p></div>}
        <div className="privacy-note"><span className="lock" aria-hidden="true">✦</span><span>El sorteo es compartido entre dispositivos. Cada consulta devuelve un solo destinatario; asegúrate de que nadie más mire la pantalla.</span></div>
      </div>
    </div>
  </section>;
}

function Empty({ onSetup }) {
  return <section className="screen active" aria-labelledby="empty-title"><div className="panel status-card"><div className="status-icon" aria-hidden="true">✧</div><h2 id="empty-title">Todavía no hay sorteo</h2><p>La persona organizadora debe preparar la lista y crear el sorteo antes de que puedan descubrir sus asignaciones.</p><button className="primary" onClick={onSetup}>Preparar participantes <span aria-hidden="true">→</span></button></div></section>;
}

export default function App() {
  const [draw, setDraw] = useState(null);
  const [names, setNames] = useState([...INITIAL_NAMES]);
  const [screen, setScreen] = useState('home');
  const [loadStatus, setLoadStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [reviewNames, setReviewNames] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [drawError, setDrawError] = useState('');
  const [savingDraw, setSavingDraw] = useState(false);

  async function loadDraw() {
    setLoadStatus('loading'); setLoadError('');
    try {
      const result = await requestJson('/api/draw');
      const saved = result.exists ? { names: result.names, createdAt: result.createdAt } : null;
      setDraw(saved);
      if (saved) setNames(saved.names);
      setLoadStatus('ready');
    } catch (error) { setLoadError(error.message); setLoadStatus('error'); }
  }

  useEffect(() => { loadDraw(); }, []);

  function createRequest(cleanedNames) {
    if (draw) { setScreen('lookup'); return; }
    setDrawError(''); setReviewNames(cleanedNames); setConfirmOpen(true);
  }

  async function confirmDraw(code) {
    if (!code.trim()) { setDrawError('Escribe el código de organización configurado en Cloudflare.'); return; }
    setSavingDraw(true); setDrawError('');
    try {
      await requestJson('/api/draw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Organizer-Code': code.trim() },
        body: JSON.stringify({ names: reviewNames }),
      });
      const result = await requestJson('/api/draw');
      const saved = { names: result.names, createdAt: result.createdAt };
      setDraw(saved); setNames(saved.names); setConfirmOpen(false); setScreen('lookup');
    } catch (error) {
      setDrawError(error.message);
      if (/ya fue creado|already exists/i.test(error.message)) await loadDraw();
    } finally { setSavingDraw(false); }
  }

  const currentScreen = screen === 'setup' ? <Setup names={names} setNames={setNames} draw={draw} onCreate={createRequest} />
    : screen === 'lookup' ? (draw ? <Lookup key={draw.createdAt} draw={draw} /> : <Empty onSetup={() => setScreen('setup')} />)
      : <Home hasDraw={Boolean(draw)} loading={loadStatus === 'loading'} onStart={() => setScreen(draw ? 'lookup' : 'setup')} />;

  return <><Header /><main>
    {loadStatus === 'error' && <div className="connection-error" role="alert"><span>{loadError}</span><button className="secondary" onClick={loadDraw}>Reintentar conexión</button></div>}
    {currentScreen}{screen !== 'home' && <button className="text-button subtle-link" onClick={() => setScreen('home')}>← Volver al inicio</button>}
  </main>
    <ConfirmDialog open={confirmOpen} names={reviewNames} error={drawError} saving={savingDraw} onCancel={() => setConfirmOpen(false)} onConfirm={confirmDraw} />
  </>;
}
