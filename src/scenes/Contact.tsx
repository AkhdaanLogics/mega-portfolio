import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { contact } from '@/content';
import { useScene } from '@/hooks/useScene';
import { OutlineFillHeading, WordStagger } from '@/components/TextAnimations';

gsap.registerPlugin(ScrollTrigger);

export default function Contact() {
  const { reduced, palette } = useScene();
  const sectionRef = useRef<HTMLElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (reduced || !innerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.contact-anim',
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 78%',
            once: true,
          },
        },
      );
    }, innerRef);
    return () => ctx.revert();
  }, [reduced]);

  useEffect(() => {
    if (reduced) return;
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = section.clientWidth;
      canvas.height = section.clientHeight;
    };
    resize();

    const pointer = { x: -9999, y: -9999 };
    const particles = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.8 + 0.7,
    }));

    const onMove = (e: MouseEvent) => {
      const rect = section.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };

    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Gentle cursor repulsion
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 130) {
          const force = ((130 - dist) / 130) * 0.65;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }

        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        // Constellation lines between nearby particles
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 110) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.globalAlpha = (1 - d / 110) * 0.16;
            ctx.strokeStyle = palette.fg;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = palette.fg;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    };

    window.addEventListener('resize', resize);
    section.addEventListener('mousemove', onMove, { passive: true });
    section.addEventListener('mouseleave', onLeave);
    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      section.removeEventListener('mousemove', onMove);
      section.removeEventListener('mouseleave', onLeave);
    };
  }, [palette.fg, reduced]);

  return (
    <footer className="contact" id="contact" ref={sectionRef}>
      <canvas ref={canvasRef} className="contact__canvas" aria-hidden="true" />
      <div className="contact__inner" ref={innerRef}>
        <div className="contact-anim mb-4 inline-flex items-center gap-2 border border-[var(--cream-20)] px-3 py-1 text-[10px] uppercase tracking-[0.22em] text-[var(--cream-60)]">
          <span>OUTPUT // CONNECT</span>
        </div>
        <OutlineFillHeading
          text={contact.headline}
          className="contact-anim mb-4 text-4xl font-bold leading-tight sm:text-5xl"
        />
        <p className="contact-anim mx-auto mb-8 max-w-xl text-sm leading-relaxed text-[var(--cream-80)]">
          <WordStagger text={contact.subline} onScroll />
        </p>

        <div className="contact-anim mb-10 flex flex-wrap items-center justify-center gap-4">
          <a className="btn-coral" href={`mailto:${contact.email}`}>
            Contact Me
          </a>
          <a className="btn-cream" href={contact.cvUrl} download>
            Download CV
          </a>
        </div>

        <nav className="contact-anim" aria-label="Social links">
          <ul className="flex flex-wrap items-center justify-center gap-6 text-xs uppercase tracking-widest">
            {contact.socials.map((s) => (
              <li key={s.label}>
                <a
                  className="anim-underline text-[var(--cream-80)] transition-colors hover:text-[var(--cream)]"
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="contact-anim mt-14 border-t border-[var(--cream-12)] pt-6 text-[11px] uppercase tracking-[0.18em] text-[var(--cream-40)]">
          &copy; {new Date().getFullYear()} Muhammad Akhdaan &middot; Inside the Machine
        </div>
      </div>
    </footer>
  );
}
