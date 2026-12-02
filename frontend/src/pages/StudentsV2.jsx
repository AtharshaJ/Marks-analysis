
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './StudentList.css'
import './StudentsV2.css'
import API_URL from '../config'

function StudentsV2({ user }) {
    const navigate = useNavigate()

    const [students, setStudents] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')
    const [deletingId, setDeletingId] = useState(null)

    const API_BASE_URL = API_URL

    const fetchStudents = async () => {
        try {
            setLoading(true)
            setError('')

            const response = await fetch(
                `${API_BASE_URL}/api/student-management-v2/students`,
                {
                    method: 'GET',
                    credentials: 'include'
                }
            )

            const result = await response.json()

            if (!response.ok) {
                throw new Error(
                    result.message || 'Unable to retrieve students.'
                )
            }

            const sortedStudents = [...(result.students || [])].sort(
                (a, b) =>
                    String(a.index_number).localeCompare(
                        String(b.index_number),
                        undefined,
                        { numeric: true }
                    )
            )

            setStudents(sortedStudents)

        } catch (error) {
            console.error('Students V2 error:', error)
            setError(error.message)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchStudents()
    }, [])

    const filteredStudents = students.filter(student => {
        const searchText = search.toLowerCase()

        return (
            String(student.index_number)
                .toLowerCase()
                .includes(searchText) ||
            String(student.student_name)
                .toLowerCase()
                .includes(searchText)
        )
    })

    const handleDelete = async (event, student) => {
        event.stopPropagation()

        const confirmed = window.confirm(
            `Permanently delete ${student.student_name} (${student.index_number})?\n\nThis will also permanently delete the student's marks and subject registrations. This action cannot be undone.`
        )

        if (!confirmed) return

        try {
            setDeletingId(student.id)
            setError('')

            const response = await fetch(
                `${API_BASE_URL}/api/student-management-v2/students/${student.id}`,
                {
                    method: 'DELETE',
                    credentials: 'include'
                }
            )

            const result = await response.json()

            if (!response.ok) {
                throw new Error(
                    result.message || 'Unable to delete student.'
                )
            }

            setStudents(previous =>
                previous.filter(item => item.id !== student.id)
            )

        } catch (error) {
            console.error('Student deletion error:', error)
            setError(error.message)
        } finally {
            setDeletingId(null)
        }
    }

    return (
        <div className="student-list-page students-v2-page">

            <header className="student-list-header">
                <div className="student-list-brand">
                    <div className="student-list-brand-icon">
                        MA
                    </div>

                    <div>
                        <h2>Marks <span>Analysis</span></h2>
                        <p>Teacher Portal</p>
                    </div>
                </div>

                <button
                    className="subject-analysis-back-btn"
                    onClick={() => navigate('/employee')}
                >
                    ← Back to Dashboard
                </button>
            </header>

            <main className="student-list-main">

                <div className="student-list-title">
                    <span>STUDENT MANAGEMENT</span>

                    <h1>
                        {user.class_assignment?.class_name || 'Student List'}
                    </h1>

                    <p>
                        View and manage the students registered in your assigned class.
                    </p>
                </div>

                <div className="student-list-card">

                    <section className="student-list-section">

                        <h2>Student Records</h2>

                        <p>
                            Class: {user.class_assignment.class_name}
                        </p>

                        {loading ? (
                            <div className="student-list-message">
                                Loading student records...
                            </div>
                        ) : error && students.length === 0 ? (
                            <div className="student-list-error">
                                {error}
                                <button
                                    type="button"
                                    onClick={fetchStudents}
                                >
                                    Try Again
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="student-list-info">
                                    <strong>
                                        Total Students: {students.length}
                                    </strong>

                                    <span>
                                        Showing {filteredStudents.length} students
                                    </span>
                                </div>

                                <div className="student-list-search">
                                    <input
                                        type="text"
                                        placeholder="Search by index number or student name..."
                                        value={search}
                                        onChange={event =>
                                            setSearch(event.target.value)
                                        }
                                    />
                                </div>

                                {error && (
                                    <div className="student-list-error">
                                        {error}
                                    </div>
                                )}

                                {filteredStudents.length === 0 ? (
                                    <div className="student-list-message">
                                        {students.length === 0
                                            ? 'No students registered in this class yet.'
                                            : 'No students match your search.'}
                                    </div>
                                ) : (
                                    <div className="student-table-wrapper">
                                        <table className="student-list-table students-v2-table">

                                            <thead>
                                                <tr>
                                                    <th>No.</th>
                                                    <th>Index Number</th>
                                                    <th>Student Name</th>
                                                    <th>Action</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {filteredStudents.map((student, index) => (
                                                    <tr
                                                        key={student.id}
                                                        className="student-clickable-row"
                                                        onClick={() =>
                                                            navigate(
                                                                `/employee/students/${student.id}/edit`
                                                            )
                                                        }
                                                    >
                                                        <td>{index + 1}</td>

                                                        <td>
                                                            {student.index_number}
                                                        </td>

                                                        <td>
                                                            {student.student_name}
                                                        </td>

                                                        <td>
                                                            <button
                                                                type="button"
                                                                className="students-v2-delete-btn"
                                                                disabled={deletingId === student.id}
                                                                onClick={event =>
                                                                    handleDelete(event, student)
                                                                }
                                                            >
                                                                {deletingId === student.id
                                                                    ? 'Deleting...'
                                                                    : 'Delete'}
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>

                                        </table>
                                    </div>
                                )}

                                <div className="students-v2-add-container">
                                    <button
                                        type="button"
                                        className="students-v2-add-btn"
                                        onClick={() =>
                                            navigate('/employee/students/add')
                                        }
                                    >
                                        + Add Student
                                    </button>
                                </div>
                            </>
                        )}

                    </section>

                </div>

            </main>
        </div>
    )
}

export default StudentsV2
