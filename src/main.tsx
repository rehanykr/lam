import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Browser UI colour follows the --brand-maroon token (index.html carries the same
// value statically for the very first paint, before CSS loads)
const brandMaroon = getComputedStyle(document.documentElement).getPropertyValue('--brand-maroon').trim();
if (brandMaroon) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', brandMaroon);

createRoot(document.getElementById('root')!).render(<App />);
