import { useEffect, type ReactNode } from 'react';
import Header from './Header';
import Footer from './Footer';
import { supabase } from '../../lib/supabase';

let scriptsInjected = false;

async function injectHeadScripts() {
  if (scriptsInjected) return;

  try {
    const { data, error } = await supabase
      .from('head_scripts')
      .select('id, script, position')
      .eq('is_active', true)
      .order('sort_order');

    if (error) return;

    scriptsInjected = true;

    (data ?? []).forEach((s) => {
      const existing = document.getElementById(`hs-${s.id}`);
      if (existing) return;

      const wrapper = document.createElement('div');
      wrapper.innerHTML = s.script;

      Array.from(wrapper.childNodes).forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as Element;

          if (el.tagName === 'SCRIPT') {
            const script = document.createElement('script');
            Array.from(el.attributes).forEach((attr) => script.setAttribute(attr.name, attr.value));
            script.textContent = el.textContent;
            script.id = `hs-${s.id}`;
            document.head.appendChild(script);
          } else {
            (el as HTMLElement).id = `hs-${s.id}`;
            document.head.appendChild(el);
          }
        }
      });
    });
  } catch {
  }
}

export default function Layout({ children }: { children: ReactNode }) {
  useEffect(() => {
    injectHeadScripts();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
