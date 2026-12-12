import Link from "next/link";
import { Simulator } from "./Simulator";
import { RealCharge } from "./RealCharge";
import { PagosEnVivo } from "./PagosEnVivo";

/** Fill these when known. Nothing is shown for a null value. */
const CREDITOS: { autor: string | null; codigo: string | null; contacto: string | null } = {
  autor: null,
  codigo: null,
  contacto: null,
};

const PASOS = [
  ["Foto", "Fotografías la página de la libreta. Cualquier letra, cualquier tachón."],
  ["Lectura", "Claude lee nombres y montos y te los muestra en una lista."],
  ["Revisión", "Corriges lo que haga falta. Hasta que confirmas, nada se guarda."],
  ["Cobro", "Un cobro CoDi por nombre, al celular del cliente o con QR. La deuda se tacha sola al confirmarse el pago."],
];

const SEGURIDAD = [
  ["El monto sale de tu libreta", "El cobro usa la cifra que guardaste, nunca una que llegue del navegador."],
  ["Pagado solo si el banco lo dice", "Primero se valida la firma del aviso de Pey; luego se consulta la transacción y debe estar pagada por el monto exacto."],
  ["Un aviso, un efecto", "Si Pey repite el mismo aviso, la deuda no se cobra ni se cuenta dos veces."],
  ["Tope por cobro", "El servidor rechaza cualquier cobro mayor al tope configurado."],
  ["Constancia con permiso", "Una página pública de buen pagador existe solo si la persona acepta."],
];

const POR_QUE = [
  ["Ya existe el hábito", "El fiado vive en una libreta. No hay que enseñarle nada nuevo al tendero: la foto es el único paso."],
  ["CoDi ya está en el celular", "El cliente autoriza desde su app de banco, sin instalar nada ni abrir cuenta con nosotros."],
  ["Cada deuda es un cobro chico", "Los montos del fiado son de decenas o pocos cientos de pesos: justo lo que cabe en un cobro por CoDi."],
  ["El dinero no pasa por nosotros", "Pey mueve el pago por CoDi y nos avisa. Nosotros solo marcamos la deuda."],
  ["Se puede comprobar", "Hay un cobro real de $0.01 que cualquiera puede pagar y ver cómo se concilia."],
];

const SIGUE = [
  ["Recordatorios por WhatsApp", "Mensaje al cliente con el enlace de pago. No está construido."],
  ["Dictado por voz", "Decir «Chela debe cuarenta y ocho» en lugar de escribirlo. No está construido."],
  ["Enlace de pago para quien no usa CoDi", "La API de Pey lo permite; en este prototipo no está conectado."],
  ["Varias sucursales", "Una libreta compartida entre cajeros. No está construido."],
];

const label = "font-mono text-xs uppercase tracking-[0.25em] text-[#8a9993]";
const h2 = "font-[family-name:var(--font-display)] text-[clamp(2.5rem,6vw,5rem)] uppercase leading-[1.02]";

export function Landing() {
  return (
    <div className="overflow-x-clip">
      <header className="sticky top-0 z-30 border-b border-[#26302d] bg-[#0b0d0c]/90 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <a href="#inicio" className="font-[family-name:var(--font-display)] text-xl uppercase tracking-wide">
            LibViva
          </a>
          <ul className="hidden gap-x-5 text-sm text-[#c3cfc9] sm:flex">
            <li><a href="#prueba" className="hover:text-white">Pruébalo</a></li>
            <li><a href="#como" className="hover:text-white">Cómo funciona</a></li>
            <li><a href="#seguridad" className="hover:text-white">Seguridad</a></li>
            <li><a href="#por-que" className="hover:text-white">Por qué</a></li>
            <li><a href="#sigue" className="hover:text-white">Lo que sigue</a></li>
            {CREDITOS.codigo && <li><a href={CREDITOS.codigo} className="hover:text-white">Código</a></li>}
            <li><Link href="/login" className="border border-[#e9efec] px-3 py-1 font-semibold hover:bg-[#e9efec] hover:text-[#0b0d0c]">Entrar</Link></li>
          </ul>
          <a href="#prueba" className="text-sm font-semibold sm:hidden">Pruébalo</a>
        </nav>
      </header>

      <main>
        <section id="inicio" className="relative isolate min-h-[88svh] px-5 pb-20 pt-16">
          <div aria-hidden className="foil-bg absolute -left-[10%] top-[60%] -z-10 h-3 w-[130%] -rotate-[14deg] opacity-90 lg:left-[52%] lg:top-[46%] lg:w-[70%]" />
          <span
            aria-hidden
            className="absolute bottom-6 left-1 -z-10 select-none font-[family-name:var(--font-display)] text-[clamp(6rem,22vw,18rem)] uppercase leading-none text-transparent [-webkit-text-stroke:1px_#26302d] [text-orientation:mixed] [writing-mode:vertical-rl] rotate-180"
          >
            Fiado
          </span>
          <div className="mx-auto grid max-w-6xl gap-10 pl-10 sm:pl-24 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div>
              <p className={label}>Hackatón México 2026 · reto CoDi + Pey API</p>
              <h1 className="mt-5 font-[family-name:var(--font-display)] text-[clamp(2.75rem,8vw,6.5rem)] uppercase leading-[1.02]">
                Foto a tu libreta, un cobro CoDi por cada nombre.
              </h1>
              <p className="mt-6 max-w-xl text-xl text-[#c3cfc9]">
                Revisas lo que leímos, cobras con CoDi y la línea se tacha sola cuando el dinero llega.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/login" className="foil-bg inline-flex min-h-12 items-center px-6 font-[family-name:var(--font-display)] text-lg uppercase tracking-wide text-[#0b0d0c] hover:brightness-110">Crear cuenta de tendero</Link>
                <a href="#prueba" className="inline-flex min-h-12 items-center border border-[#e9efec] px-6 font-semibold hover:bg-[#e9efec] hover:text-[#0b0d0c]">Pruébalo</a>
                <a href="#real" className="inline-flex min-h-12 items-center border border-[#e9efec] px-6 font-semibold hover:bg-[#e9efec] hover:text-[#0b0d0c]">Cobro real de $0.01</a>
                <Link href="/presenta" className="inline-flex min-h-12 items-center px-3 text-[#c3cfc9] underline underline-offset-4 hover:text-white">Ver la presentación</Link>
              </div>
            </div>
            <figure aria-label="Fragmento de libreta, ejemplo" className="hidden rotate-3 bg-[#dde3e6] p-5 text-[#1b2a3a] shadow-[10px_12px_0_#000] lg:block">
              <ul className="ruled font-[family-name:var(--font-hand)] text-3xl leading-[56px]">
                <li className="flex justify-between"><span>Doña Chela</span><span>$48.00</span></li>
                <li className="relative flex justify-between"><span className="opacity-50">Don Beto</span><span className="opacity-50">$135.50</span><i className="foil-bg absolute left-0 right-0 top-1/2 h-[4px] -rotate-2" /></li>
                <li className="flex justify-between"><span>Joaquín</span><span>$60.00</span></li>
              </ul>
              <figcaption className="font-mono text-[11px] uppercase tracking-widest text-[#1b2a3a]/60">Ejemplo · la tachada ya pagó</figcaption>
            </figure>
          </div>
        </section>

        <section id="prueba" className="border-t border-[#26302d] px-5 py-20">
          <div className="mx-auto max-w-6xl space-y-8">
            <div>
              <p className={label}>01 · Pruébalo</p>
              <h2 className={`${h2} mt-3`}>La libreta, de la foto al “Pagado”.</h2>
              <p className="mt-4 max-w-2xl text-lg text-[#c3cfc9]">
                Este recorrido corre en tu navegador con datos de ejemplo. Sirve para ver el flujo completo; el dinero de verdad se mueve en la siguiente sección.
              </p>
            </div>
            <Simulator />
          </div>
        </section>

        <section id="real" className="relative border-t border-[#26302d] bg-[#131716] px-5 py-20">
          <div className="mx-auto max-w-6xl space-y-6">
            <p className={label}>02 · Cobro real</p>
            <h2 className={h2}>Un centavo, de verdad.</h2>
            <p className="max-w-2xl text-lg text-[#c3cfc9]">
              Pide el cobro, autorízalo desde tu app de banco y mira cómo la pantalla cambia a “Pagado” cuando Pey avisa. Es un cobro CoDi real de $0.01.
            </p>
            <RealCharge />
            <PagosEnVivo />
          </div>
        </section>

        <section id="como" className="border-t border-[#26302d] px-5 py-20">
          <div className="mx-auto max-w-6xl">
            <p className={label}>03 · Cómo funciona</p>
            <h2 className={`${h2} mt-3`}>Cuatro pasos, ninguno nuevo.</h2>
            <ol className="mt-10 grid gap-px bg-[#26302d] sm:grid-cols-2 lg:grid-cols-4">
              {PASOS.map(([t, d], i) => (
                <li key={t} className="bg-[#0b0d0c] p-6">
                  <span className="font-[family-name:var(--font-display)] text-7xl text-[#26302d]">{i + 1}</span>
                  <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl uppercase">{t}</h3>
                  <p className="mt-2 text-[#c3cfc9]">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="seguridad" className="border-t border-[#26302d] bg-[#131716] px-5 py-20">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <p className={label}>04 · Cómo sabemos que sí pagó</p>
              <h2 className={`${h2} mt-3`}>Un “Pagado” falso cuesta dinero.</h2>
              <p className="mt-4 text-lg text-[#c3cfc9]">Por eso la pantalla no cree en nadie: solo en lo que Pey confirma.</p>
            </div>
            <dl className="divide-y divide-[#26302d] border-y border-[#26302d]">
              {SEGURIDAD.map(([t, d]) => (
                <div key={t} className="grid gap-1 py-4 sm:grid-cols-[14rem_1fr] sm:gap-6">
                  <dt className="font-semibold">{t}</dt>
                  <dd className="text-[#c3cfc9]">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="por-que" className="border-t border-[#26302d] px-5 py-20">
          <div className="mx-auto max-w-6xl">
            <p className={label}>05 · Por qué</p>
            <h2 className={`${h2} mt-3`}>Por qué esto sí cabe en una tiendita.</h2>
            <ul className="mt-10 grid gap-8 sm:grid-cols-2">
              {POR_QUE.map(([t, d]) => (
                <li key={t} className="border-l-2 border-[#7df9ff] pl-5">
                  <h3 className="text-xl font-semibold">{t}</h3>
                  <p className="mt-1 text-[#c3cfc9]">{d}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="sigue" className="border-t border-[#26302d] bg-[#131716] px-5 py-20">
          <div className="mx-auto max-w-6xl">
            <p className={label}>06 · Lo que sigue</p>
            <h2 className={`${h2} mt-3`}>Ideas, no promesas.</h2>
            <p className="mt-4 max-w-2xl text-[#c3cfc9]">Nada de esta lista está construido. Es lo que haríamos después.</p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {SIGUE.map(([t, d]) => (
                <li key={t} className="border border-dashed border-[#3b4a45] p-5">
                  <h3 className="font-semibold">{t}</h3>
                  <p className="mt-1 text-[#9aa8a2]">{d}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#26302d] px-5 py-10 text-sm text-[#9aa8a2]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <p>
            Hecho para el Hackatón México 2026
            {CREDITOS.autor ? ` por ${CREDITOS.autor}` : ""}. Los datos de la libreta de ejemplo son inventados.
          </p>
          <p className="flex gap-4">
            {CREDITOS.codigo && <a href={CREDITOS.codigo} className="underline underline-offset-4">Código</a>}
            {CREDITOS.contacto && <a href={CREDITOS.contacto} className="underline underline-offset-4">Contacto</a>}
            <Link href="/login" className="underline underline-offset-4">Entrar como tendero</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
