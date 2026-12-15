import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { Stage3 } from './stage3/Stage3';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Stage3 />
  </StrictMode>,
);
