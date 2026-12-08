#!/usr/bin/env node
/* eslint-env node */
/* global process */
/**
 * Vérifie la cohérence i18n du portfolio.
 *
 * Contrôles :
 *  1. Les trois fichiers de langue exposent exactement les mêmes clés.
 *  2. Toutes les clés appelées par t() (statiques ou dynamiques) existent dans les 3 langues.
 *  3. Aucune clé de traduction n'est orpheline (non utilisée par le code).
 *  4. Aucune chaîne affichable en dur ne subsiste dans les composants rendus.
 *
 * Code de sortie : 0 si tout est conforme, 1 sinon.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from '@babel/parser'
import traverseModule from '@babel/traverse'

const traverse = traverseModule.default ?? traverseModule

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const LOCALES = ['fr', 'en', 'es']
const LOCALES_DIR = path.join(ROOT, 'src', 'i18n', 'locales')

// Fichiers de bibliothèque non rendus par le site (templates shadcn/ui) et
// composants volontairement inutilisés : hors périmètre du contrôle visuel.
const SCAN_IGNORED = [
  'src/components/ui/accordion.jsx',
  'src/components/ui/alert-dialog.jsx',
  'src/components/ui/alert.jsx',
  'src/components/ui/avatar.jsx',
  'src/components/ui/badge.jsx',
  'src/components/ui/breadcrumb.jsx',
  'src/components/ui/button.jsx',
  'src/components/ui/calendar.jsx',
  'src/components/ui/card.jsx',
  'src/components/ui/carousel.jsx',
  'src/components/ui/chart.jsx',
  'src/components/ui/checkbox.jsx',
  'src/components/ui/command.jsx',
  'src/components/ui/context-menu.jsx',
  'src/components/ui/dialog.jsx',
  'src/components/ui/drawer.jsx',
  'src/components/ui/dropdown-menu.jsx',
  'src/components/ui/form.jsx',
  'src/components/ui/input-otp.jsx',
  'src/components/ui/input.jsx',
  'src/components/ui/label.jsx',
  'src/components/ui/menubar.jsx',
  'src/components/ui/navigation-menu.jsx',
  'src/components/ui/pagination.jsx',
  'src/components/ui/popover.jsx',
  'src/components/ui/progress.jsx',
  'src/components/ui/radio-group.jsx',
  'src/components/ui/resizable.jsx',
  'src/components/ui/scroll-area.jsx',
  'src/components/ui/select.jsx',
  'src/components/ui/separator.jsx',
  'src/components/ui/sheet.jsx',
  'src/components/ui/sidebar.jsx',
  'src/components/ui/skeleton.jsx',
  'src/components/ui/slider.jsx',
  'src/components/ui/sonner.jsx',
  'src/components/ui/switch.jsx',
  'src/components/ui/table.jsx',
  'src/components/ui/tabs.jsx',
  'src/components/ui/textarea.jsx',
  'src/components/ui/toggle-group.jsx',
  'src/components/ui/toggle.jsx',
  'src/components/ui/tooltip.jsx',
  'src/components/effects/TerminalText.jsx',
]

const TRANSLATABLE_ATTRS = new Set(['alt', 'aria-label', 'title', 'placeholder', 'label'])
const PLURAL_SUFFIXES = ['zero', 'one', 'two', 'few', 'many', 'other']

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(full) : [full]
  })
}

function flatten(obj, prefix = '', out = new Map()) {
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object') {
      out.set(fullKey, value)
      flatten(value, fullKey, out)
    } else {
      out.set(fullKey, value)
    }
  }
  return out
}

function hasKey(map, key) {
  if (map.has(key)) return true
  if ([...map.keys()].some((candidate) => candidate.startsWith(`${key}.`))) return true
  if (PLURAL_SUFFIXES.some((suffix) => map.has(`${key}_${suffix}`))) return true
  if (PLURAL_SUFFIXES.some((suffix) => [...map.keys()].some((candidate) => candidate.startsWith(`${key}_${suffix}.`)))) {
    return true
  }
  return false
}

function dynamicToRegex(templateKey) {
  const source = templateKey
    .split(/\$\{[^}]*\}/)
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('[^.]+')
  // Une clé dynamique peut désigner un parent (ex. expérience.items) :
  // on accepte aussi tous ses descendants.
  return new RegExp(`^${source}(?:\\..*)?$`)
}

function isRenderedComponent(relativePath) {
  if (!/\.(jsx?|tsx?)$/.test(relativePath)) return false
  if (relativePath.startsWith('src/data/')) return false
  if (relativePath.startsWith('src/lib/')) return false
  if (SCAN_IGNORED.includes(relativePath)) return false
  return true
}

function hasLetters(value) {
  return /[A-Za-zÀ-ÖØ-öø-ÿ]{2,}/.test(value)
}

function collapse(value) {
  return value.replace(/\s+/g, ' ').trim()
}

const errors = []
const warnings = []

// --- 1. Chargement + parité des clés ---------------------------------------
const locales = {}
for (const locale of LOCALES) {
  const file = path.join(LOCALES_DIR, `${locale}.json`)
  try {
    locales[locale] = flatten(JSON.parse(fs.readFileSync(file, 'utf8')))
  } catch (error) {
    errors.push(`Impossible de lire ${path.relative(ROOT, file)} : ${error.message}`)
    locales[locale] = new Map()
  }
}

const referenceKeys = [...locales.fr.keys()].sort()
for (const locale of LOCALES) {
  if (locale === 'fr') continue
  const missing = referenceKeys.filter((key) => !locales[locale].has(key))
  const extra = [...locales[locale].keys()].filter((key) => !locales.fr.has(key))
  if (missing.length) errors.push(`[${locale}] ${missing.length} clé(s) manquante(s) : ${missing.slice(0, 10).join(', ')}`)
  if (extra.length) errors.push(`[${locale}] ${extra.length} clé(s) orpheline(s) par rapport au fr : ${extra.slice(0, 10).join(', ')}`)
}

// --- 2. Couverture du contenu dynamique ------------------------------------
// Les données de src/data sont le fallback anglais. Chaque entrée affichée doit
// avoir sa traduction indexée dans les trois langues, sinon le site reste
// partiellement en anglais. Le contrôle compare donc les tableaux de données
// aux tableaux de traductions.
const DYNAMIC_COLLECTIONS = [
  {
    file: 'src/data/experience.js',
    exportName: 'experiences',
    localePath: 'experience.entries',
    fields: [
      { key: 'role', source: 'role', type: 'string' },
      { key: 'company', source: 'company', type: 'string' },
      { key: 'location', source: 'location', type: 'string' },
      { key: 'period', source: 'period', type: 'string' },
      { key: 'items', source: 'description', type: 'array' },
      { key: 'tags', source: 'tags', type: 'array' },
      { key: 'impact', source: 'impact', type: 'string' },
    ],
  },
  {
    file: 'src/data/projects.js',
    exportName: 'projects',
    localePath: 'projects.list',
    fields: [
      { key: 'title', source: 'title', type: 'string' },
      { key: 'tagline', source: 'tagline', type: 'string' },
      { key: 'description', source: 'description', type: 'string' },
      { key: 'fullDescription', source: 'fullDescription', type: 'string' },
      { key: 'problem', source: 'problem', type: 'string' },
      { key: 'solution', source: 'solution', type: 'string' },
      { key: 'impact', source: 'impact', type: 'string' },
      { key: 'role', source: 'role', type: 'string' },
      { key: 'vision', source: 'vision', type: 'string' },
      { key: 'metrics', source: 'metrics', type: 'array' },
      // `stack` contient des noms de technologies : non traduits par choix
      // éditorial (voir AGENTS.md §7). useLocalizedData conserve le fallback.
    ],
  },
  {
    file: 'src/data/projects.js',
    exportName: 'techProjects',
    localePath: 'projects.techProjects',
    fields: [
      { key: 'title', source: 'title', type: 'string' },
      { key: 'description', source: 'description', type: 'string' },
    ],
  },
  {
    file: 'src/data/skills.js',
    exportName: 'skillCategories',
    localePath: 'expertise.skillCategories',
    fields: [
      { key: 'title', source: 'title', type: 'string' },
      { key: 'skills', source: 'skills', type: 'array' },
    ],
  },
  {
    file: 'src/data/skills.js',
    exportName: 'expertise',
    localePath: 'expertise.depths',
    fields: [
      { key: 'area', source: 'area', type: 'string' },
      { key: 'description', source: 'description', type: 'string' },
    ],
  },
]

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function childIndexes(map, prefix) {
  const regex = new RegExp(`^${escapeRegex(prefix)}\\.(\\d+)$`)
  return [...map.keys()]
    .map((key) => key.match(regex))
    .filter(Boolean)
    .map((match) => Number(match[1]))
}

function extractArrayExports(relativePath) {
  const absolute = path.join(ROOT, relativePath)
  const ast = parse(fs.readFileSync(absolute, 'utf8'), {
    sourceType: 'module',
    plugins: ['jsx'],
  })
  const collections = {}

  traverse(ast, {
    ExportNamedDeclaration(nodePath) {
      const declaration = nodePath.node.declaration
      if (declaration?.type !== 'VariableDeclaration') return
      for (const declarator of declaration.declarations) {
        if (declarator.id.type !== 'Identifier' || declarator.init?.type !== 'ArrayExpression') continue
        collections[declarator.id.name] = declarator.init.elements
          .filter(Boolean)
          .map((element) => {
            const shape = {}
            if (element.type !== 'ObjectExpression') return shape
            for (const property of element.properties) {
              if (property.type !== 'ObjectProperty') continue
              const key = property.key.name ?? property.key.value
              shape[key] =
                property.value.type === 'ArrayExpression'
                  ? { type: 'array', length: property.value.elements.filter(Boolean).length }
                  : { type: 'value' }
            }
            return shape
          })
      }
    },
  })

  return collections
}

for (const spec of DYNAMIC_COLLECTIONS) {
  let collections
  try {
    collections = extractArrayExports(spec.file)
  } catch (error) {
    errors.push(`Impossible d’analyser ${spec.file} : ${error.message}`)
    continue
  }

  const items = collections[spec.exportName]
  if (!items) {
    errors.push(`${spec.file} : export ${spec.exportName} introuvable`)
    continue
  }

  for (const locale of LOCALES) {
    const map = locales[locale]
    const expectedCount = items.length
    const actualCount = childIndexes(map, spec.localePath).length
    if (actualCount !== expectedCount) {
      errors.push(
        `[${locale}] ${spec.localePath} : ${actualCount} entrée(s) traduite(s) pour ${expectedCount} entrée(s) dans ${spec.exportName}`
      )
    }

    for (let index = 0; index < expectedCount; index += 1) {
      const item = items[index] ?? {}
      for (const field of spec.fields) {
        const source = item[field.source]
        if (!source) continue
        const translationPath = `${spec.localePath}.${index}.${field.key}`
        if (!map.has(translationPath)) {
          errors.push(`[${locale}] contenu dynamique : clé ${translationPath} manquante`)
        } else if (field.type === 'array' && source.type === 'array') {
          const translatedLength = childIndexes(map, translationPath).length
          if (translatedLength !== source.length) {
            errors.push(
              `[${locale}] ${translationPath} : ${translatedLength} élément(s) traduit(s) pour ${source.length} attendu(s)`
            )
          }
        } else if (field.type === 'string' && typeof map.get(translationPath) !== 'string') {
          errors.push(`[${locale}] ${translationPath} : valeur texte attendue`)
        }
      }
    }
  }
}

// --- 2/3. Analyse du code source -------------------------------------------
const sourceFiles = walk(path.join(ROOT, 'src'))
  .map((file) => path.relative(ROOT, file))
  .filter(isRenderedComponent)

const staticKeys = new Set()
const dynamicKeys = []
const optionalDynamicKeys = []
const hardcoded = []

for (const relativePath of sourceFiles) {
  const absolute = path.join(ROOT, relativePath)
  const code = fs.readFileSync(absolute, 'utf8')
  let ast
  try {
    ast = parse(code, {
      sourceType: 'module',
      plugins: ['jsx', 'typescript'],
      errorRecovery: true,
    })
  } catch (error) {
    warnings.push(`Parse impossible (${relativePath}) : ${error.message}`)
    continue
  }

  traverse(ast, {
    CallExpression(nodePath) {
      const { callee, arguments: args } = nodePath.node
      const calleeName = callee.type === 'Identifier' ? callee.name : callee.property?.name
      const isTranslationCall = calleeName === 't'
      const isHelperCall = typeof calleeName === 'string' && calleeName.startsWith('getTranslated')
      if ((!isTranslationCall && !isHelperCall) || !args.length) return

      const first = args[0]
      const keyNode = isTranslationCall
        ? first
        : args.find((arg) => arg.type === 'StringLiteral' || arg.type === 'TemplateLiteral')
      if (!keyNode) return

      if (keyNode.type === 'StringLiteral') {
        if (isTranslationCall) staticKeys.add(keyNode.value)
      } else if (keyNode.type === 'TemplateLiteral' && keyNode.quasis.length) {
        const raw = keyNode.quasis.map((quasi) => quasi.value.raw).join('${*}')
        if (raw.includes('${*}')) {
          if (isTranslationCall) dynamicKeys.push(raw)
          else optionalDynamicKeys.push(raw)
        } else if (isTranslationCall) {
          staticKeys.add(raw)
        }
      }
    },

    JSXText(nodePath) {
      const value = collapse(nodePath.node.value)
      if (!value || !hasLetters(value)) return
      if (/^[&·—–\-/|]+;?$/.test(value)) return
      hardcoded.push({
        file: relativePath,
        line: nodePath.node.loc?.start.line ?? 0,
        text: value,
        kind: 'texte JSX',
      })
    },

    JSXAttribute(nodePath) {
      const name = nodePath.node.name?.name
      if (!TRANSLATABLE_ATTRS.has(name)) return
      const value = nodePath.node.value
      if (!value) return
      if (value.type === 'StringLiteral' && hasLetters(value.value)) {
        hardcoded.push({
          file: relativePath,
          line: value.loc?.start.line ?? 0,
          text: value.value,
          kind: `attribut ${name}`,
        })
      }
      if (value.type === 'JSXExpressionContainer' && value.expression.type === 'StringLiteral') {
        if (hasLetters(value.expression.value)) {
          hardcoded.push({
            file: relativePath,
            line: value.expression.loc?.start.line ?? 0,
            text: value.expression.value,
            kind: `attribut ${name}`,
          })
        }
      }
    },

    JSXExpressionContainer(nodePath) {
      const { expression } = nodePath.node
      if (expression.type !== 'StringLiteral' || !hasLetters(expression.value)) return
      // Un littéral affiché directement en JSX (entre accolades).
      const parent = nodePath.parent
      if (parent.type === 'JSXAttribute') return
      hardcoded.push({
        file: relativePath,
        line: expression.loc?.start.line ?? 0,
        text: expression.value,
        kind: 'expression JSX',
      })
    },
  })
}

// --- Validation des clés utilisées -----------------------------------------
const dynamicRegexes = [...new Set(dynamicKeys)].map((key) => ({ key, regex: dynamicToRegex(key) }))
const optionalRegexes = [...new Set(optionalDynamicKeys)].map((key) => ({ key, regex: dynamicToRegex(key) }))
const allDynamicRegexes = [...dynamicRegexes, ...optionalRegexes]

for (const key of staticKeys) {
  for (const locale of LOCALES) {
    const map = locales[locale]
    if (!hasKey(map, key)) {
      errors.push(`[${locale}] clé t('${key}') introuvable`)
    }
  }
}

for (const { key, regex } of dynamicRegexes) {
  for (const locale of LOCALES) {
    const map = locales[locale]
    const matched = [...map.keys()].some((candidate) => regex.test(candidate))
    if (!matched) {
      errors.push(`[${locale}] clé dynamique ${key.replace(/\$\{\*\}/g, '${…}')} sans correspondance`)
    }
  }
}

// --- Clés orphelines --------------------------------------------------------
const staticList = [...staticKeys]
const usedLeaves = new Set()
for (const leaf of referenceKeys) {
  if (locales.fr.get(leaf) && typeof locales.fr.get(leaf) === 'object') continue
  const usedByStatic = staticList.some(
    (key) =>
      key === leaf ||
      leaf.startsWith(`${key}.`) ||
      PLURAL_SUFFIXES.some((suffix) => leaf === `${key}_${suffix}` || leaf.startsWith(`${key}_${suffix}.`))
  )
  const usedByDynamic = allDynamicRegexes.some(({ regex }) => regex.test(leaf))
  if (usedByStatic || usedByDynamic) usedLeaves.add(leaf)
}
const orphans = referenceKeys.filter(
  (key) => !usedLeaves.has(key) && locales.fr.get(key) !== undefined && typeof locales.fr.get(key) !== 'object'
)
if (orphans.length) {
  warnings.push(`${orphans.length} clé(s) non référencée(s) : ${orphans.join(', ')}`)
}

// --- Rapport ----------------------------------------------------------------
const printSection = (title, lines, level = 'info') => {
  const icon = level === 'error' ? '✖' : level === 'warn' ? '⚠' : '✔'
  console.log(`${icon} ${title}`)
  for (const line of lines) console.log(`  ${line}`)
}

console.log('=== Contrôle i18n du portfolio ===\n')
console.log(`Langues          : ${LOCALES.join(', ')}`)
console.log(`Clés traduisibles: ${referenceKeys.filter((key) => typeof locales.fr.get(key) !== 'object').length}`)
console.log(`Fichiers scannés : ${sourceFiles.length}\n`)

if (errors.length) printSection(`${errors.length} erreur(s)`, errors, 'error')
else printSection('Parité des clés et appels t() conformes', [])

if (hardcoded.length) {
  printSection(
    `${hardcoded.length} chaîne(s) affichable(s) en dur`,
    hardcoded.map(({ file, line, text, kind }) => `${file}:${line} [${kind}] « ${text} »`),
    'error'
  )
} else {
  printSection('Aucune chaîne affichable en dur détectée', [])
}

if (warnings.length) printSection(`${warnings.length} avertissement(s)`, warnings, 'warn')

const failed = errors.length > 0 || hardcoded.length > 0
console.log(`\n${failed ? '✖ ÉCHEC' : '✔ SUCCÈS'} — ${failed ? 'corrigez les points ci-dessus.' : 'i18n conforme.'}`)
process.exit(failed ? 1 : 0)
