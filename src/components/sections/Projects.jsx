import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useScrollAnimation } from '@/hooks/useScrollAnimation'
import { ExternalLink, Github, X, Sparkles, ArrowRight } from 'lucide-react'
import { CardHoverGlow, ScanOverlay } from '@/components/effects/ScanLines'
import { useTranslation } from 'react-i18next'
import { useLocalizedData } from '@/hooks/useLocalizedData'

function ProjectModal({ project, onClose, labels, categoryLabel }) {
  const { t } = useTranslation()
  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  if (!project) return null

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
    >
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
        onClick={onClose}
        aria-hidden="true"
      />

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={project.title}
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#080b12] shadow-2xl"
      >
        <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-gray-900 to-black">
          <img
            src={project.images?.[0]}
            alt={project.title}
            className="w-full h-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

          <button
            type="button"
            onClick={onClose}
            aria-label={labels.close}
            className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 inline-flex items-center justify-center w-9 h-9 rounded-full bg-black/60 backdrop-blur-sm border border-white/10 text-gray-300 hover:text-white hover:bg-black/80 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {project.category === 'flagship' && (
              <span className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-400 bg-blue-500/10 rounded-md border border-blue-500/20">
                <Sparkles size={10} />
                {labels.featured}
              </span>
            )}
            <span className="px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-gray-400 bg-white/5 rounded-md border border-white/10">
              {categoryLabel}
            </span>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-white">{project.title}</h3>
          <p className="text-sm text-blue-400/80 font-medium mb-6">{project.tagline}</p>

          {project.metrics && (
            <div className="grid grid-cols-3 gap-2 mb-6">
              {project.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="text-center p-2.5 rounded-lg border"
                  style={{ backgroundColor: 'var(--theme-bg-003)', borderColor: 'var(--theme-border-005)' }}
                >
                  <div className="text-xs sm:text-sm font-semibold text-foreground">{metric.value}</div>
                  <div className="text-[10px] text-muted-foreground/90 mt-0.5">{metric.label}</div>
                </div>
              ))}
            </div>
          )}

          <p className="text-sm text-gray-400 leading-relaxed">
            {project.fullDescription || project.description}
          </p>

          <div className="grid sm:grid-cols-3 gap-4 sm:gap-5 mt-6">
            {[
              ['problem', project.problem],
              ['solution', project.solution],
              ['impact', project.impact],
            ].map(([key, text]) =>
              text ? (
                <div key={key}>
                  <h4 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/90 mb-1.5">
                    {labels[key]}
                  </h4>
                  <p className="text-sm text-gray-400 leading-relaxed">{text}</p>
                </div>
              ) : null
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 mt-6">
            {project.stack.map((tech) => (
              <span
                key={tech}
                className="px-2.5 py-1 text-xs font-medium text-gray-400 rounded-md border"
                style={{ backgroundColor: 'var(--theme-bg-004)', borderColor: 'var(--theme-border-006)' }}
              >
                {tech}
              </span>
            ))}
          </div>

          {project.images && project.images.length > 1 && (
            <div className="grid sm:grid-cols-2 gap-3 mt-6">
              {project.images.slice(1).map((image, index) => (
                <div key={image} className="overflow-hidden rounded-lg border border-white/[0.06]">
                  <img
                    src={image}
                    alt={t('projects.screenshotAlt', { index: index + 2, title: project.title })}
                    loading="lazy"
                    decoding="async"
                    className="w-full aspect-[16/10] object-cover object-top"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 mt-7 pt-5 border-t" style={{ borderColor: 'var(--theme-border-005)' }}>
            <div className="flex items-center gap-4">
              {project.links?.site && (
                <a
                  href={project.links.site}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-green-400 hover:text-green-300 transition-colors"
                >
                  <ExternalLink size={15} />
                  {labels.visit}
                </a>
              )}
              {project.links?.github && (
                <a
                  href={project.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-blue-400 hover:text-blue-300 transition-colors"
                >
                  <Github size={15} />
                  {labels.source}
                </a>
              )}
            </div>
            <p className="text-xs text-gray-500 italic">“{project.vision}”</p>
          </div>
        </div>
      </motion.div>
    </motion.div>,
    document.body
  )
}

export default function Projects() {
  const { t } = useTranslation()
  const [ref, isVisible] = useScrollAnimation()
  const [activeFilter, setActiveFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)

  const { projects } = useLocalizedData()
  const filtersConfig = t('projects.filters', { returnObjects: true })
  const labels = t('projects.expandedLabels', { returnObjects: true })
  const filterKeys = Object.keys(filtersConfig)

  const filtered = projects.filter(
    (project) => activeFilter === 'all' || project.category === activeFilter
  )
  const selectedProject = projects.find((project) => project.id === selectedId)

  return (
    <section
      id="projects"
      ref={ref}
      className="relative py-24 sm:py-32 lg:py-40 overflow-hidden bg-black"
    >
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-blue-500/3 to-transparent pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-12 sm:mb-16"
        >
          <span className="section-label text-blue-400/70 mb-4 block">
            <span className="section-label-dot bg-blue-500" />
            {t('projects.sectionLabel')}
          </span>
          <h2 className="section-title text-foreground mb-4">
            {t('projects.title')}
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto">
            {t('projects.subtitle')}
          </p>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="flex flex-wrap items-center justify-center gap-2 mb-10 sm:mb-12"
        >
          {filterKeys.map((key) => {
            const count =
              key === 'all'
                ? projects.length
                : projects.filter((project) => project.category === key).length

            return (
              <button
                key={key}
                onClick={() => setActiveFilter(key)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                  activeFilter === key
                    ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                    : 'text-gray-500 hover:text-muted-foreground/80 border border-transparent'
                }`}
              >
                {filtersConfig[key]}
                <span
                  className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded ${
                    activeFilter === key ? 'bg-blue-500/15 text-blue-300' : 'bg-white/5 text-gray-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </motion.div>

        {/* Project grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeFilter}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
          >
            <ScanOverlay active={isVisible}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {filtered.map((project, index) => (
                  <CardHoverGlow key={project.id} className="h-full">
                    <motion.article
                      initial={{ opacity: 0, y: 24 }}
                      animate={isVisible ? { opacity: 1, y: 0 } : {}}
                      transition={{ duration: 0.45, delay: 0.05 + index * 0.05 }}
                      className="h-full flex flex-col rounded-xl overflow-hidden card-elevated group/card"
                    >
                      <div
                        className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-gray-900 to-black cursor-pointer"
                        onClick={() => setSelectedId(project.id)}
                      >
                        <img
                          src={project.images?.[0]}
                          alt={project.title}
                          loading={index < 3 ? 'eager' : 'lazy'}
                          decoding="async"
                          width="1280"
                          height="800"
                          className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover/card:scale-[1.04]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent pointer-events-none" />

                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                          {project.category === 'flagship' && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-blue-300 bg-black/60 backdrop-blur-sm rounded-md border border-blue-500/25">
                              <Sparkles size={10} />
                              {t('projects.featuredBadge')}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedId(project.id)}
                          aria-label={`${t('projects.details')} — ${project.title}`}
                          className="absolute bottom-3 right-3 inline-flex items-center justify-center w-9 h-9 rounded-full bg-black/60 backdrop-blur-sm border border-white/10 text-white opacity-0 translate-y-1 group-hover/card:opacity-100 group-hover/card:translate-y-0 transition-all duration-300"
                        >
                          <ArrowRight size={15} />
                        </button>
                      </div>

                      <div className="flex flex-col flex-1 p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-base sm:text-lg font-semibold text-foreground group-hover/card:text-blue-400 transition-colors">
                              {project.title}
                            </h3>
                            <p className="text-xs sm:text-[13px] text-blue-400/70 font-medium mt-0.5">
                              {project.tagline}
                            </p>
                          </div>
                          {project.links?.site && (
                            <a
                              href={project.links.site}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={t('projects.visitProject', { title: project.title })}
                              className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/[0.06] text-gray-500 hover:text-green-400 hover:border-green-500/30 transition-colors"
                            >
                              <ExternalLink size={14} />
                            </a>
                          )}
                        </div>

                        <p className="text-sm text-gray-500 leading-relaxed mt-2.5 line-clamp-2">
                          {project.description}
                        </p>

                        <div className="flex flex-wrap gap-1.5 mt-4">
                          {project.stack.slice(0, 3).map((tech) => (
                            <span
                              key={tech}
                              className="px-2 py-0.5 text-[10px] font-medium text-gray-500 rounded border"
                              style={{ backgroundColor: 'var(--theme-bg-004)', borderColor: 'var(--theme-border-006)' }}
                            >
                              {tech}
                            </span>
                          ))}
                          {project.stack.length > 3 && (
                            <span className="px-2 py-0.5 text-[10px] text-gray-600">
                              {t('projects.moreTech', { count: project.stack.length - 3 })}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-3 mt-auto pt-4">
                          <button
                            type="button"
                            onClick={() => setSelectedId(project.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-blue-400 transition-colors"
                          >
                            {t('projects.details')}
                            <ArrowRight size={12} />
                          </button>
                          <span className="text-[10px] uppercase tracking-wider text-gray-600">
                            {filtersConfig[project.category]}
                          </span>
                        </div>
                      </div>
                    </motion.article>
                  </CardHoverGlow>
                ))}
              </div>
            </ScanOverlay>
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {selectedProject && (
          <ProjectModal
            key={selectedProject.id}
            project={selectedProject}
            onClose={() => setSelectedId(null)}
            labels={{ ...labels, featured: t('projects.featuredBadge') }}
            categoryLabel={filtersConfig[selectedProject.category]}
          />
        )}
      </AnimatePresence>
    </section>
  )
}
