# Prompts utilizados – tests-iniciales

## Contexto
Proyecto: AI4Devs-tdd – ATS (Applicant Tracking System)  
Stack: Node.js + Express + TypeScript + Prisma + Jest + ts-jest

---

## Prompt 1 – Exploración del código existente

> "Analiza los ficheros `validator.ts`, `candidateService.ts`, `Candidate.ts`, `Education.ts`, `WorkExperience.ts` y `Resume.ts` del backend. Identifica las dos familias principales de tests unitarios para la funcionalidad de inserción de candidatos: validación de datos de entrada y guardado en base de datos."

**Resultado:** Se identificaron:
- Familia 1 – Validación: `validateCandidateData` en `validator.ts` (sin dependencias externas, ideal para tests puros).
- Familia 2 – BD: `addCandidate` en `candidateService.ts`, que invoca `Candidate.save()`, `Education.save()`, `WorkExperience.save()` y `Resume.save()`, todos usando `PrismaClient`.

---

## Prompt 2 – Estrategia de mock para Prisma

> "Los modelos de dominio instancian `PrismaClient` a nivel de módulo. ¿Cuál es la mejor forma de mockearlo en Jest con ts-jest para que los tests no requieran base de datos real? Necesito que el mock sea accesible en los tests para verificar llamadas."

**Resultado:** Uso de `jest.mock('@prisma/client', factory)` con variables prefijadas con `mock` (p.ej. `mockCandidateCreate`), que Jest/ts-jest eleva (hoist) por encima del `jest.mock`, permitiendo referenciarlas dentro del factory y en los tests.

---

## Prompt 3 – Generación del fichero de tests

> "Crea el fichero `backend/src/tests/tests-iniciales.test.ts` con una suite Jest que cubra:
> 1. Validación de datos (firstName, lastName, email, phone, address, educations, workExperiences, cv) con casos felices y casos de error.
> 2. Guardado en BD mockeando PrismaClient: verificar que `candidate.create` se llama con los datos correctos, que se devuelve el candidato guardado con id, que se guardan educación/experiencia/CV asociados, y que un email duplicado (error P2002) lanza el mensaje adecuado.
> Usa `beforeEach(() => jest.clearAllMocks())` para aislar cada test."

**Resultado:** Suite de 26 tests distribuidos en las dos familias, todos pasando con Prisma mockeado (sin BD).

---

## Prompt 4 – Configuración de ts-jest sin warnings

> "ts-jest advierte que `isolatedModules` en `jest.config.js` está deprecado. ¿Cómo lo muevo al `tsconfig.json` sin romper el build de producción?"

**Resultado:** Añadir `"isolatedModules": true` en `compilerOptions` de `tsconfig.json` y eliminar el campo `transform` del `jest.config.js`. Esta opción acelera la compilación en tests y no afecta al build de producción porque `tsc` sigue generando los mismos artefactos.
