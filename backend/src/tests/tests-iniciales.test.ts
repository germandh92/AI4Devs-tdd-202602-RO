/**
 * Suite de tests unitarios para la inserción de candidatos.
 * Cubre dos familias:
 *   1. Recepción y validación de datos del formulario
 *   2. Guardado en base de datos (Prisma mockeado)
 */

// --- Mock de Prisma (debe estar antes de cualquier import que use PrismaClient) ---

const mockCandidateCreate = jest.fn();
const mockCandidateUpdate = jest.fn();
const mockCandidateFindUnique = jest.fn();
const mockEducationCreate = jest.fn();
const mockWorkExperienceCreate = jest.fn();
const mockResumeCreate = jest.fn();

jest.mock('@prisma/client', () => ({
    PrismaClient: jest.fn(() => ({
        candidate: {
            create: mockCandidateCreate,
            update: mockCandidateUpdate,
            findUnique: mockCandidateFindUnique,
        },
        education: {
            create: mockEducationCreate,
            update: jest.fn(),
        },
        workExperience: {
            create: mockWorkExperienceCreate,
            update: jest.fn(),
        },
        resume: {
            create: mockResumeCreate,
        },
    })),
    Prisma: {
        PrismaClientInitializationError: class PrismaClientInitializationError extends Error {
            constructor(message?: string) {
                super(message);
                this.name = 'PrismaClientInitializationError';
            }
        },
    },
}));

import { validateCandidateData } from '../application/validator';
import { addCandidate } from '../application/services/candidateService';

// ---------------------------------------------------------------------------
// Datos de prueba reutilizables
// ---------------------------------------------------------------------------

const validCandidateData = {
    firstName: 'Ana',
    lastName: 'Martínez',
    email: 'ana.martinez@example.com',
    phone: '612345678',
    address: 'Calle Gran Vía 10',
};

const candidateWithExtras = {
    ...validCandidateData,
    educations: [
        { institution: 'UPM', title: 'Informática', startDate: '2015-09-01', endDate: '2019-06-30' },
    ],
    workExperiences: [
        { company: 'Acme Corp', position: 'Developer', description: 'Backend dev', startDate: '2020-01-01', endDate: '2023-12-31' },
    ],
    cv: { filePath: 'uploads/cv.pdf', fileType: 'application/pdf' },
};

// ---------------------------------------------------------------------------
// Familia 1: Validación / recepción de datos del formulario
// ---------------------------------------------------------------------------

describe('Familia 1 – Validación de datos de entrada', () => {
    describe('Candidato completo y válido', () => {
        it('no lanza ningún error con datos correctos', () => {
            expect(() => validateCandidateData(validCandidateData)).not.toThrow();
        });

        it('no lanza error con educación, experiencia y CV válidos', () => {
            expect(() => validateCandidateData(candidateWithExtras)).not.toThrow();
        });
    });

    describe('Nombre (firstName / lastName)', () => {
        it('lanza error si firstName está vacío', () => {
            expect(() =>
                validateCandidateData({ ...validCandidateData, firstName: '' })
            ).toThrow('Invalid name');
        });

        it('lanza error si firstName tiene menos de 2 caracteres', () => {
            expect(() =>
                validateCandidateData({ ...validCandidateData, firstName: 'A' })
            ).toThrow('Invalid name');
        });

        it('lanza error si lastName contiene números', () => {
            expect(() =>
                validateCandidateData({ ...validCandidateData, lastName: 'García2' })
            ).toThrow('Invalid name');
        });

        it('acepta nombres con tildes y eñes', () => {
            expect(() =>
                validateCandidateData({ ...validCandidateData, firstName: 'Íñigo' })
            ).not.toThrow();
        });
    });

    describe('Email', () => {
        it('lanza error si el email no tiene formato válido', () => {
            expect(() =>
                validateCandidateData({ ...validCandidateData, email: 'no-es-un-email' })
            ).toThrow('Invalid email');
        });

        it('lanza error si el email está vacío', () => {
            expect(() =>
                validateCandidateData({ ...validCandidateData, email: '' })
            ).toThrow('Invalid email');
        });

        it('acepta email con subdominio', () => {
            expect(() =>
                validateCandidateData({ ...validCandidateData, email: 'user@mail.empresa.com' })
            ).not.toThrow();
        });
    });

    describe('Teléfono (opcional)', () => {
        it('no lanza error si el teléfono está ausente', () => {
            const { phone, ...withoutPhone } = validCandidateData as any;
            expect(() => validateCandidateData(withoutPhone)).not.toThrow();
        });

        it('lanza error si el teléfono no empieza por 6, 7 o 9', () => {
            expect(() =>
                validateCandidateData({ ...validCandidateData, phone: '812345678' })
            ).toThrow('Invalid phone');
        });

        it('lanza error si el teléfono tiene menos de 9 dígitos', () => {
            expect(() =>
                validateCandidateData({ ...validCandidateData, phone: '61234567' })
            ).toThrow('Invalid phone');
        });
    });

    describe('Educación', () => {
        it('lanza error si la institución está vacía', () => {
            expect(() =>
                validateCandidateData({
                    ...validCandidateData,
                    educations: [{ institution: '', title: 'Grado', startDate: '2015-09-01' }],
                })
            ).toThrow('Invalid institution');
        });

        it('lanza error si la fecha de inicio no tiene formato YYYY-MM-DD', () => {
            expect(() =>
                validateCandidateData({
                    ...validCandidateData,
                    educations: [{ institution: 'UPM', title: 'Grado', startDate: '01/09/2015' }],
                })
            ).toThrow('Invalid date');
        });
    });

    describe('Experiencia laboral', () => {
        it('lanza error si la empresa está vacía', () => {
            expect(() =>
                validateCandidateData({
                    ...validCandidateData,
                    workExperiences: [{ company: '', position: 'Dev', startDate: '2020-01-01' }],
                })
            ).toThrow('Invalid company');
        });

        it('lanza error si la descripción supera 200 caracteres', () => {
            expect(() =>
                validateCandidateData({
                    ...validCandidateData,
                    workExperiences: [{ company: 'Acme', position: 'Dev', description: 'x'.repeat(201), startDate: '2020-01-01' }],
                })
            ).toThrow('Invalid description');
        });
    });

    describe('CV', () => {
        it('lanza error si cv no tiene filePath', () => {
            expect(() =>
                validateCandidateData({
                    ...validCandidateData,
                    cv: { filePath: '', fileType: 'application/pdf' },
                })
            ).toThrow('Invalid CV data');
        });

        it('no lanza error si cv es un objeto vacío', () => {
            expect(() =>
                validateCandidateData({ ...validCandidateData, cv: {} })
            ).not.toThrow();
        });
    });

    describe('Modo edición (con id)', () => {
        it('no valida campos cuando se proporciona id', () => {
            expect(() => validateCandidateData({ id: 5 })).not.toThrow();
        });
    });
});

// ---------------------------------------------------------------------------
// Familia 2: Guardado en base de datos (Prisma mockeado)
// ---------------------------------------------------------------------------

describe('Familia 2 – Guardado en base de datos', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('Inserción básica de candidato', () => {
        it('llama a prisma.candidate.create con los datos correctos', async () => {
            const savedCandidate = { id: 1, ...validCandidateData };
            mockCandidateCreate.mockResolvedValue(savedCandidate);

            await addCandidate(validCandidateData);

            expect(mockCandidateCreate).toHaveBeenCalledTimes(1);
            expect(mockCandidateCreate).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        firstName: 'Ana',
                        lastName: 'Martínez',
                        email: 'ana.martinez@example.com',
                    }),
                })
            );
        });

        it('devuelve el candidato guardado con el id asignado por la BD', async () => {
            const savedCandidate = { id: 42, ...validCandidateData };
            mockCandidateCreate.mockResolvedValue(savedCandidate);

            const result = await addCandidate(validCandidateData);

            expect(result).toEqual(savedCandidate);
            expect(result.id).toBe(42);
        });
    });

    describe('Inserción con educación', () => {
        it('guarda los registros de educación asociados al candidato', async () => {
            const savedCandidate = { id: 1, ...validCandidateData };
            mockCandidateCreate.mockResolvedValue(savedCandidate);
            mockEducationCreate.mockResolvedValue({ id: 10, candidateId: 1 });

            await addCandidate({
                ...validCandidateData,
                educations: [{ institution: 'UPM', title: 'Informática', startDate: '2015-09-01' }],
            });

            expect(mockEducationCreate).toHaveBeenCalledTimes(1);
            expect(mockEducationCreate).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({ institution: 'UPM', title: 'Informática' }),
                })
            );
        });
    });

    describe('Inserción con experiencia laboral', () => {
        it('guarda los registros de experiencia asociados al candidato', async () => {
            const savedCandidate = { id: 1, ...validCandidateData };
            mockCandidateCreate.mockResolvedValue(savedCandidate);
            mockWorkExperienceCreate.mockResolvedValue({ id: 20, candidateId: 1 });

            await addCandidate({
                ...validCandidateData,
                workExperiences: [{ company: 'Acme', position: 'Dev', startDate: '2020-01-01' }],
            });

            expect(mockWorkExperienceCreate).toHaveBeenCalledTimes(1);
            expect(mockWorkExperienceCreate).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({ company: 'Acme', position: 'Dev' }),
                })
            );
        });
    });

    describe('Inserción con CV', () => {
        it('guarda el CV asociado al candidato', async () => {
            const savedCandidate = { id: 1, ...validCandidateData };
            mockCandidateCreate.mockResolvedValue(savedCandidate);
            mockResumeCreate.mockResolvedValue({ id: 30, candidateId: 1, filePath: 'uploads/cv.pdf', fileType: 'application/pdf' });

            await addCandidate({
                ...validCandidateData,
                cv: { filePath: 'uploads/cv.pdf', fileType: 'application/pdf' },
            });

            expect(mockResumeCreate).toHaveBeenCalledTimes(1);
            expect(mockResumeCreate).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({ filePath: 'uploads/cv.pdf', fileType: 'application/pdf' }),
                })
            );
        });
    });

    describe('Errores de BD', () => {
        it('lanza error claro cuando el email ya existe (código P2002)', async () => {
            const duplicateError = Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
            mockCandidateCreate.mockRejectedValue(duplicateError);

            await expect(addCandidate(validCandidateData)).rejects.toThrow(
                'The email already exists in the database'
            );
        });

        it('no llama a prisma.candidate.create si los datos son inválidos', async () => {
            await expect(
                addCandidate({ ...validCandidateData, email: 'correo-invalido' })
            ).rejects.toThrow('Invalid email');

            expect(mockCandidateCreate).not.toHaveBeenCalled();
        });
    });
});
