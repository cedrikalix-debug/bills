import { useParams, Link } from 'react-router-dom'
import CvScreeningLesson from './Lesson.jsx'
import BooleanLesson from './BooleanLesson.jsx'
import JobAdvertLesson from './JobAdvertLesson.jsx'
import OutreachLesson from './OutreachLesson.jsx'
import SubmissionLesson from './SubmissionLesson.jsx'

const LESSONS = {
  'cv-screening': CvScreeningLesson,
  'boolean-search': BooleanLesson,
  'job-advert': JobAdvertLesson,
  'outreach-sequence': OutreachLesson,
  'notes-submission': SubmissionLesson,
}

export default function LessonRouter() {
  const { slug } = useParams()
  const LessonComponent = LESSONS[slug]

  if (!LessonComponent) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <p>This lesson doesn't exist yet.</p>
        <Link to="/dashboard">← Back to dashboard</Link>
      </div>
    )
  }

  return <LessonComponent />
}

export const BUILT_LESSON_IDS = Object.keys(LESSONS)
