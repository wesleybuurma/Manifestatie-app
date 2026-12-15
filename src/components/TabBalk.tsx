import { NavLink } from 'react-router';
import { IcoonHuis, IcoonKalender, IcoonSchuifjes, IcoonSter } from './Iconen';

const TABS = [
  { naar: '/', label: 'Overzicht', Icoon: IcoonHuis, exact: true },
  { naar: '/successen', label: 'Successen', Icoon: IcoonSter, exact: false },
  { naar: '/terugblik', label: 'Terugblik', Icoon: IcoonKalender, exact: false },
  { naar: '/instellingen', label: 'Instellingen', Icoon: IcoonSchuifjes, exact: false },
];

export function TabBalk() {
  return (
    <nav className="tabbalk" aria-label="Hoofdmenu">
      {TABS.map(({ naar, label, Icoon, exact }) => (
        <NavLink key={naar} to={naar} end={exact} className={({ isActive }) => `tab${isActive ? ' tab-actief' : ''}`}>
          <Icoon maat={26} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
