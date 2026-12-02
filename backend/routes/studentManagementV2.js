
import express from 'express'
import supabase from '../supabase.js'
import { verifySession } from '../middleware/authMiddleware.js'

const router = express.Router()

// --------------------------------------------------
// Shared helpers
// --------------------------------------------------

async function getAssignedClass(employeeId) {
    const { data, error } = await supabase
        .from('class_divisions')
        .select('id, class_name, grade')
        .eq('class_teacher_id', employeeId)
        .maybeSingle()

    if (error) throw error

    return data
}

async function requireEmployeeClass(req, res) {
    if (req.user?.type !== 'employee') {
        res.status(403).json({
            success: false,
            message: 'Employee access required.'
        })
        return null
    }

    const assignedClass = await getAssignedClass(req.user.id)

    if (!assignedClass) {
        res.status(403).json({
            success: false,
            message: 'You are not assigned as a Class Teacher.'
        })
        return null
    }

    return assignedClass
}

function validStudentId(value) {
    const id = Number(value)
    return Number.isSafeInteger(id) && id > 0 ? id : null
}

// Get the available subjects and their basket names for a class.
async function getAvailableBasketSubjects(subjectGroup) {
    const { data: subjects, error: subjectError } = await supabase
        .from('subjects')
        .select('id, subject_name, basket_id')
        .eq('subject_group', subjectGroup)
        .not('basket_id', 'is', null)

    if (subjectError) throw subjectError

    const basketIds = [
        ...new Set((subjects || []).map(subject => subject.basket_id))
    ]

    let basketMap = {}

    if (basketIds.length > 0) {
        const { data: baskets, error: basketError } = await supabase
            .from('subject_baskets')
            .select('id, basket_name')
            .in('id', basketIds)

        if (basketError) throw basketError

        basketMap = Object.fromEntries(
            (baskets || []).map(basket => [
                basket.id,
                basket.basket_name
            ])
        )
    }

    return (subjects || []).map(subject => ({
        ...subject,
        basket_name: basketMap[subject.basket_id]
    }))
}

// Validate the non-A/L subject selections.
async function validateBasketSelections(grade, selectedSubjects) {
    if (
        !selectedSubjects ||
        typeof selectedSubjects !== 'object' ||
        Array.isArray(selectedSubjects)
    ) {
        throw new Error('Invalid basket subject selections.')
    }

    let subjectGroup = null

    if (grade >= 6 && grade <= 9) {
        subjectGroup = 'Junior Secondary'
    } else if (grade >= 10 && grade <= 11) {
        subjectGroup = 'OL'
    }

    if (!subjectGroup) {
        if (Object.keys(selectedSubjects).length !== 0) {
            throw new Error('This grade does not require basket subjects.')
        }

        return []
    }

    const availableSubjects =
        await getAvailableBasketSubjects(subjectGroup)

    const basketNames = [
        ...new Set(
            availableSubjects.map(subject => subject.basket_name)
                .filter(Boolean)
        )
    ].sort()

    if (grade >= 6 && grade <= 9) {
        if (
            basketNames.length !== 1 ||
            basketNames[0] !== 'Aesthetics'
        ) {
            throw new Error(
                'The Aesthetics basket is not configured correctly.'
            )
        }
    } else if (grade >= 10 && grade <= 11) {
        if (basketNames.length !== 3) {
            throw new Error(
                `Grade ${grade} requires exactly three configured baskets.`
            )
        }
    }

    const selectedBasketNames = Object.keys(selectedSubjects).sort()

    if (
        JSON.stringify(selectedBasketNames) !==
        JSON.stringify(basketNames)
    ) {
        throw new Error(
            'Please select one subject from every required basket.'
        )
    }

    const selections = []

    for (const basketName of basketNames) {
        const subjectId = String(
            selectedSubjects[basketName] || ''
        )

        if (!/^\d+$/.test(subjectId) || Number(subjectId) <= 0) {
            throw new Error(
                `Please select a valid subject from ${basketName}.`
            )
        }

        const matchingSubject = availableSubjects.find(subject =>
            String(subject.id) === subjectId &&
            subject.basket_name === basketName
        )

        if (!matchingSubject) {
            throw new Error(
                `The selected subject does not belong to ${basketName}.`
            )
        }

        selections.push({
            basket_name: basketName,
            subject_id: matchingSubject.id
        })
    }

    return selections
}

// Validate A/L stream and subject selections.
async function validateALSelections(alStreamId, alSubjectNumbers) {
    const streamId = Number(alStreamId)

    if (!Number.isInteger(streamId) || streamId <= 0) {
        throw new Error('Please select a valid A/L stream.')
    }

    if (
        !Array.isArray(alSubjectNumbers) ||
        alSubjectNumbers.length !== 3
    ) {
        throw new Error('Please select exactly three A/L subjects.')
    }

    const subjectNumbers = alSubjectNumbers.map(subject =>
        String(subject || '').trim()
    )

    if (
        subjectNumbers.some(subject => !subject) ||
        new Set(subjectNumbers).size !== 3
    ) {
        throw new Error('Please select three different A/L subjects.')
    }

    const [
        { data: stream, error: streamError },
        { data: subjects, error: subjectsError }
    ] = await Promise.all([
        supabase
            .from('al_streams')
            .select('id')
            .eq('id', streamId)
            .maybeSingle(),

        supabase
            .from('al_subjects')
            .select('subject_no')
            .in('subject_no', subjectNumbers)
    ])

    if (streamError) throw streamError
    if (subjectsError) throw subjectsError

    if (!stream) {
        throw new Error('The selected A/L stream is invalid.')
    }

    if ((subjects || []).length !== 3) {
        throw new Error('One or more selected A/L subjects are invalid.')
    }

    return {
        streamId,
        subjectNumbers
    }
}

// Fetch all registrations belonging to a student.
async function getStudentRegistrations(studentId) {
    const [
        { data: basketSubjects, error: basketError },
        { data: alSubjects, error: alError }
    ] = await Promise.all([
        supabase
            .from('student_basket_subjects')
            .select('id, basket_name, subject_id')
            .eq('student_id', studentId),

        supabase
            .from('al_student_subjects')
            .select('id, subject_no')
            .eq('student_id', studentId)
    ])

    if (basketError) throw basketError
    if (alError) throw alError

    return {
        basketSubjects: basketSubjects || [],
        alSubjects: alSubjects || []
    }
}

// --------------------------------------------------
// GET /students
// List students in the logged-in teacher's class.
// --------------------------------------------------

router.get('/students', verifySession, async (req, res) => {
    try {
        const assignedClass = await requireEmployeeClass(req, res)
        if (!assignedClass) return

        const { data: students, error } = await supabase
            .from('students')
            .select('id, index_number, student_name, class_id, is_active, created_at, al_stream_id')
            .eq('class_id', assignedClass.id)
            .order('student_name', { ascending: true })

        if (error) throw error

        const studentIds = (students || []).map(student => student.id)

        let basketRows = []
        let alRows = []

        if (studentIds.length > 0) {
            const [
                { data: baskets, error: basketError },
                { data: alSubjects, error: alError }
            ] = await Promise.all([
                supabase
                    .from('student_basket_subjects')
                    .select('student_id, basket_name, subject_id')
                    .in('student_id', studentIds),

                supabase
                    .from('al_student_subjects')
                    .select('student_id, subject_no')
                    .in('student_id', studentIds)
            ])

            if (basketError) throw basketError
            if (alError) throw alError

            basketRows = baskets || []
            alRows = alSubjects || []
        }

        const formattedStudents = (students || []).map(student => ({
            ...student,
            basket_subjects: basketRows.filter(
                row => row.student_id === student.id
            ),
            al_subjects: alRows.filter(
                row => row.student_id === student.id
            )
        }))

        return res.status(200).json({
            success: true,
            class: assignedClass,
            count: formattedStudents.length,
            students: formattedStudents
        })

    } catch (error) {
        console.error('V2 student list error:', error)

        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve students.'
        })
    }
})

// --------------------------------------------------
// GET /students/:studentId
// Retrieve one student for editing.
// --------------------------------------------------

router.get('/students/:studentId', verifySession, async (req, res) => {
    try {
        const assignedClass = await requireEmployeeClass(req, res)
        if (!assignedClass) return

        const studentId = validStudentId(req.params.studentId)

        if (!studentId) {
            return res.status(400).json({
                success: false,
                message: 'Invalid student ID.'
            })
        }

        const { data: student, error } = await supabase
            .from('students')
            .select('id, index_number, student_name, class_id, is_active, created_at, al_stream_id')
            .eq('id', studentId)
            .eq('class_id', assignedClass.id)
            .maybeSingle()

        if (error) throw error

        if (!student) {
            return res.status(404).json({
                success: false,
                message: 'Student not found in your assigned class.'
            })
        }

        const registrations =
            await getStudentRegistrations(studentId)

        return res.status(200).json({
            success: true,
            student: {
                ...student,
                basket_subjects: registrations.basketSubjects,
                al_subjects: registrations.alSubjects,
                selectedSubjects: Object.fromEntries(
                    registrations.basketSubjects.map(row => [
                        row.basket_name,
                        String(row.subject_id)
                    ])
                ),
                selectedALSubjects: registrations.alSubjects.map(
                    row => row.subject_no
                )
            }
        })

    } catch (error) {
        console.error('V2 student details error:', error)

        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve student details.'
        })
    }
})

// --------------------------------------------------
// PUT /students/:studentId
// Update student details and subject registrations.
// --------------------------------------------------

router.put('/students/:studentId', verifySession, async (req, res) => {
    let studentId
    let assignedClass
    let previousStudent
    let previousRegistrations
    let studentUpdated = false
    let basketRowsDeleted = false
    let alRowsDeleted = false

    try {
        assignedClass = await requireEmployeeClass(req, res)
        if (!assignedClass) return

        studentId = validStudentId(req.params.studentId)

        if (!studentId) {
            return res.status(400).json({
                success: false,
                message: 'Invalid student ID.'
            })
        }

        const {
            indexNumber,
            studentName,
            selectedSubjects,
            alStreamId,
            alSubjectNumbers
        } = req.body

        const cleanIndexNumber = String(indexNumber || '').trim()
        const cleanStudentName = String(studentName || '').trim()

        if (!cleanIndexNumber || cleanIndexNumber.length > 30) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid student index number.'
            })
        }

        if (!cleanStudentName || cleanStudentName.length > 150) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid student name.'
            })
        }

        // Confirm ownership before reading or modifying registrations.
        const { data: student, error: studentError } = await supabase
            .from('students')
            .select('id, index_number, student_name, class_id, is_active, created_at, al_stream_id')
            .eq('id', studentId)
            .eq('class_id', assignedClass.id)
            .maybeSingle()

        if (studentError) throw studentError

        if (!student) {
            return res.status(404).json({
                success: false,
                message: 'Student not found in your assigned class.'
            })
        }

        previousStudent = student
        previousRegistrations =
            await getStudentRegistrations(studentId)

        // Validate all new selections before making changes.
        let newBasketRows = []
        let newALRows = []
        let newStreamId = null

        if ([12, 13].includes(Number(assignedClass.grade))) {
            const validated = await validateALSelections(
                alStreamId,
                alSubjectNumbers
            )

            newStreamId = validated.streamId
            newALRows = validated.subjectNumbers.map(subjectNo => ({
                student_id: studentId,
                subject_no: subjectNo
            }))
        } else {
            newBasketRows = await validateBasketSelections(
                Number(assignedClass.grade),
                selectedSubjects
            )

            newBasketRows = newBasketRows.map(row => ({
                student_id: studentId,
                basket_name: row.basket_name,
                subject_id: row.subject_id
            }))
        }

        // Update the existing student without changing the student ID,
        // class, active status or creation date.
        const { error: updateError } = await supabase
            .from('students')
            .update({
                index_number: cleanIndexNumber,
                student_name: cleanStudentName,
                al_stream_id: newStreamId
            })
            .eq('id', studentId)
            .eq('class_id', assignedClass.id)

        if (updateError) throw updateError

        studentUpdated = true

        // Replace old basket registrations.
        const { error: deleteBasketError } = await supabase
            .from('student_basket_subjects')
            .delete()
            .eq('student_id', studentId)

        if (deleteBasketError) throw deleteBasketError

        basketRowsDeleted = true

        // Replace old A/L registrations.
        const { error: deleteALError } = await supabase
            .from('al_student_subjects')
            .delete()
            .eq('student_id', studentId)

        if (deleteALError) throw deleteALError

        alRowsDeleted = true

        // Insert the new registrations.
        if (newBasketRows.length > 0) {
            const { error: insertBasketError } = await supabase
                .from('student_basket_subjects')
                .insert(newBasketRows)

            if (insertBasketError) throw insertBasketError
        }

        if (newALRows.length > 0) {
            const { error: insertALError } = await supabase
                .from('al_student_subjects')
                .insert(newALRows)

            if (insertALError) throw insertALError
        }

        return res.status(200).json({
            success: true,
            message: `${cleanStudentName} updated successfully.`,
            student: {
                ...previousStudent,
                index_number: cleanIndexNumber,
                student_name: cleanStudentName,
                al_stream_id: newStreamId,
                class_id: assignedClass.id
            }
        })

    } catch (error) {
        console.error('V2 student update error:', error)

        // Best-effort rollback if a later operation fails.
        if (studentId && previousStudent) {
            const rollbackErrors = []

            if (studentUpdated) {
                const { error } = await supabase
                    .from('students')
                    .update({
                        index_number: previousStudent.index_number,
                        student_name: previousStudent.student_name,
                        al_stream_id: previousStudent.al_stream_id
                    })
                    .eq('id', studentId)
                    .eq('class_id', assignedClass.id)

                if (error) rollbackErrors.push(error.message)
            }

            if (basketRowsDeleted) {
                const { error } = await supabase
                    .from('student_basket_subjects')
                    .delete()
                    .eq('student_id', studentId)

                if (error) rollbackErrors.push(error.message)

                if (!error && previousRegistrations.basketSubjects.length > 0) {
                    const { error: restoreError } = await supabase
                        .from('student_basket_subjects')
                        .insert(
                            previousRegistrations.basketSubjects.map(row => ({
                                student_id: studentId,
                                basket_name: row.basket_name,
                                subject_id: row.subject_id
                            }))
                        )

                    if (restoreError) rollbackErrors.push(restoreError.message)
                }
            }

            if (alRowsDeleted) {
                const { error } = await supabase
                    .from('al_student_subjects')
                    .delete()
                    .eq('student_id', studentId)

                if (error) rollbackErrors.push(error.message)

                if (!error && previousRegistrations.alSubjects.length > 0) {
                    const { error: restoreError } = await supabase
                        .from('al_student_subjects')
                        .insert(
                            previousRegistrations.alSubjects.map(row => ({
                                student_id: studentId,
                                subject_no: row.subject_no
                            }))
                        )

                    if (restoreError) rollbackErrors.push(restoreError.message)
                }
            }

            if (rollbackErrors.length > 0) {
                console.error('V2 rollback errors:', rollbackErrors)
            }
        }

        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: 'A student with this index number already exists.'
            })
        }

        return res.status(500).json({
            success: false,
            message: error.message || 'Unable to update the student.'
        })
    }
})

// --------------------------------------------------
// DELETE /students/:studentId
// Permanently delete a student.
// Related marks and registrations cascade automatically.
// --------------------------------------------------

router.delete('/students/:studentId', verifySession, async (req, res) => {
    try {
        const assignedClass = await requireEmployeeClass(req, res)
        if (!assignedClass) return

        const studentId = validStudentId(req.params.studentId)

        if (!studentId) {
            return res.status(400).json({
                success: false,
                message: 'Invalid student ID.'
            })
        }

        const { data: deletedStudent, error } = await supabase
            .from('students')
            .delete()
            .eq('id', studentId)
            .eq('class_id', assignedClass.id)
            .select('id, student_name, index_number')
            .maybeSingle()

        if (error) throw error

        if (!deletedStudent) {
            return res.status(404).json({
                success: false,
                message: 'Student not found in your assigned class.'
            })
        }

        return res.status(200).json({
            success: true,
            message: `${deletedStudent.student_name} was permanently deleted.`,
            student: deletedStudent
        })

    } catch (error) {
        console.error('V2 student deletion error:', error)

        return res.status(500).json({
            success: false,
            message: 'Unable to delete the student.'
        })
    }
})

export default router
