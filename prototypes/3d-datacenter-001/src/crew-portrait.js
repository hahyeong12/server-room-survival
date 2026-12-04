// Original inline vector portraits, drawn for this game. Role only; no state or judgement.
export function crewPortrait(role) {
  if(!['mentor','player','customer'].includes(role))return null;
  const senior=role==='mentor',client=role==='customer';
  const shirt=client?'#627a92':senior?'#40665b':'#7a7260';
  return `<svg viewBox="0 0 80 88" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <rect width="80" height="88" rx="10" fill="#313d38"/>
    <path d="M4 88V75Q8 59 30 58H50Q72 59 76 75V88" fill="${shirt}"/>
    <path d="M33 49H47V64L40 70 33 64" fill="#bc9275"/>
    <path d="M22 29Q22 10 40 10Q58 10 58 29V39Q56 56 40 57Q24 56 22 39Z" fill="#d8b291"/>
    <path d="M20 33V24Q20 5 40 6Q61 6 60 29L57 37 53 23Q37 29 29 20L25 36Z" fill="${senior?'#38423b':'#292f2c'}"/>
    <path d="M29 36H35M45 36H51" stroke="#303a32" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M39 38L37 45H42M34 49Q40 53 46 49" fill="none" stroke="#966e56" stroke-width="1.5"/>
    ${senior?'<path d="M26 33H37V41H26ZM43 33H54V41H43ZM37 36H43" fill="none" stroke="#52645b" stroke-width="1.7"/>':''}
    <path d="M28 61L40 74 52 61M40 74V88" fill="none" stroke="#aec4b5" stroke-width="2"/>
    <rect x="52" y="72" width="12" height="9" rx="1" fill="#dae1cf"/><path d="M55 75H61M55 78H59" stroke="#5c7467"/>
    ${client?'':'<path d="M57 30Q65 30 64 41L58 47M58 47L50 48" fill="none" stroke="#8fa79a" stroke-width="3"/>'}
  </svg>`;
}
