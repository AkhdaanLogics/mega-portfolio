import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { projects, Project } from '@/content';
import { useScene } from '@/hooks/useScene';
import { OutlineFillHeading } from '@/components/TextAnimations';

gsap.registerPlugin(ScrollTrigger);

const STAGES = ['DATA', 'TRAIN', 'EVALUATE', 'DEPLOY'];

/**
 * Animates a numeric prefix/value inside strings like "92%", "180ms", "3.2x", "<2s", "95.1"
 */
function AnimatedMetricValue({ value, triggerKey, reduced }: { value: string; triggerKey: string; reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;

    const match = value.match(/^([^0-9.]*)([0-9]+(?:\.[0-9]+)?)(.*)$/);
    if (!match) {
      el.textContent = value;
      return;
    }

    const [, prefix, numStr, suffix] = match;
    const target = parseFloat(numStr);
    const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
    const state = { val: 0 };

    const tween = gsap.to(state, {
      val: target,
      duration: 0.75,
      ease: 'power2.out',
      onUpdate: () => {
        el.textContent = `${prefix}${state.val.toFixed(decimals)}${suffix}`;
      },
    });

    return () => {
      tween.kill();
    };
  }, [value, triggerKey, reduced]);

  return (
    <div
      ref={ref}
      className="text-2xl font-bold text-[var(--cream)] sm:text-3xl"
      style={{ fontFamily: 'var(--font-mono)' }}
    >
      {value}
    </div>
  );
}

function ProjectCard({ project, stageIndex, reduced }: { project: Project; stageIndex: number; reduced: boolean }) {
  return (
    <article className="project-panel">
      <div>
        <div className="mb-2 text-xs uppercase tracking-[0.2em] text-[var(--cream-60)]">
          STAGE 0{stageIndex + 1} · {STAGES[stageIndex]}
        </div>
        <h3
          className="mb-3 text-2xl font-bold text-[var(--cream)] sm:text-3xl"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {project.title}
        </h3>
        <p className="mb-5 text-sm leading-relaxed text-[var(--cream-80)]">{project.description}</p>

        <div className="mb-6 flex flex-wrap gap-2">
          {project.tags.map((tag) => (
            <span
              key={tag}
              className="project-tag border border-[var(--cream-20)] px-2.5 py-1 text-xs text-[var(--cream)]"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <a className="btn-coral" href={project.demo} target="_blank" rel="noreferrer">
            Live Demo
          </a>
          <a className="btn-cream" href={project.github} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a className="btn-cream" href={project.caseStudy} target="_blank" rel="noreferrer">
            Case Study
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
        {project.metrics.map((m) => (
          <div key={m.label} className="project-metric border border-[var(--cream-20)] bg-[var(--navy-deep)] p-4">
            <AnimatedMetricValue value={m.value} triggerKey={project.id} reduced={reduced} />
            <div className="mt-1 text-xs uppercase tracking-widest text-[var(--cream-60)]">
              {m.label}
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}

export default function Projects() {
  const { reduced } = useScene();
  const sectionRef = useRef<HTMLElement>(null);
  const cardWrapRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [progressPct, setProgressPct] = useState(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reduced) return;

    const st = ScrollTrigger.create({
      trigger: el,
      pin: true,
      start: 'top top',
      end: `+=${projects.length * 90}%`,
      scrub: 0.6,
      onUpdate: (self) => {
        const p = self.progress;
        setProgressPct(Math.round(p * 100));
        const idx = Math.min(projects.length - 1, Math.floor(p * projects.length));
        setActiveIdx((prev) => {
          if (prev !== idx && cardWrapRef.current) {
            gsap.fromTo(
              cardWrapRef.current,
              { opacity: 0.35, clipPath: 'inset(0 0 12% 0)' },
              { opacity: 1, clipPath: 'inset(0 0 0% 0)', duration: 0.45, ease: 'power3.out' },
            );
          }
          return idx;
        });
      },
    });

    return () => st.kill();
  }, [reduced]);

  // Stagger tags & metric cards whenever active project changes
  useEffect(() => {
    if (reduced || !cardWrapRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.project-tag',
        { y: 8, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.35, stagger: 0.04, ease: 'power2.out' },
      );
      gsap.fromTo(
        '.project-metric',
        { x: 12, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.4, stagger: 0.07, ease: 'power2.out' },
      );
    }, cardWrapRef);
    return () => ctx.revert();
  }, [activeIdx, reduced]);

  if (reduced) {
    return (
      <section id="work" className="projects py-20" aria-label="Selected Work">
        <div className="mx-auto max-w-6xl space-y-8 px-6">
          <div>
            <div className="mb-2 text-xs uppercase tracking-[0.2em] text-[var(--cream-60)]">
              LAYER 05 / 05 · PIPELINE
            </div>
            <OutlineFillHeading
              text="Selected Work"
              className="text-3xl font-bold sm:text-5xl"
            />
          </div>
          {projects.map((proj, idx) => (
            <ProjectCard key={proj.id} project={proj} stageIndex={idx % STAGES.length} reduced={reduced} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section id="work" ref={sectionRef} className="projects" aria-label="Selected Work">
      <div className="projects__pin">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 text-xs uppercase tracking-[0.2em] text-[var(--cream-60)]">
              LAYER 05 / 05 · ML PIPELINE
            </div>
            <OutlineFillHeading
              text="Selected Work"
              className="text-3xl font-bold sm:text-5xl"
            />
          </div>
          <div className="text-xs tracking-widest text-[var(--cream-60)]">
            0{activeIdx + 1} / 0{projects.length}
          </div>
        </div>

        {/* Pipeline Stage Indicators */}
        <div>
          <div className="pipeline-bar" role="tablist" aria-label="ML Pipeline Stages">
            {STAGES.map((stage, idx) => (
              <button
                key={stage}
                type="button"
                role="tab"
                aria-selected={idx === activeIdx}
                onClick={() => setActiveIdx(idx)}
                className={`pipeline-stage text-left ${idx <= activeIdx ? 'pipeline-stage--active' : ''}`}
              >
                <span className="mr-2" aria-hidden="true">
                  0{idx + 1}
                </span>
                {stage}
              </button>
            ))}
          </div>
          <div className="pipeline-progress mt-2" aria-hidden="true">
            <div className="pipeline-progress__fill" style={{ width: `${Math.max(12, progressPct)}%` }} />
          </div>
        </div>

        <div ref={cardWrapRef}>
          <ProjectCard project={projects[activeIdx]} stageIndex={activeIdx} reduced={reduced} />
        </div>
      </div>
    </section>
  );
}
