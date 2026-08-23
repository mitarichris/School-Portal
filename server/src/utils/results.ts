import Submission from '../models/Submission';
import ExamSubmission from '../models/ExamSubmission';

export type ResultStatus = 'NOT_YET_COMPETENT' | 'GOOD' | 'COMPETENT' | 'PENDING';

export const computeCompetency = (score?: number, maxScore?: number): ResultStatus => {
  if (score === undefined || score === null) return 'PENDING';
  const total = maxScore && maxScore > 0 ? maxScore : 100;
  const pct = (score / total) * 100;
  if (pct > 80) return 'COMPETENT';
  if (pct >= 70) return 'GOOD';
  return 'NOT_YET_COMPETENT';
};

export interface StudentResult {
  id: string;
  type: 'ASSIGNMENT' | 'EXAM';
  title: string;
  courseId?: string;
  courseName?: string;
  score?: number;
  maxScore?: number;
  status: ResultStatus;
  feedback?: string;
  fileUrl?: string;
  submittedAt?: Date;
  gradedAt?: Date;
}

export async function buildStudentResults(studentId: string): Promise<StudentResult[]> {
  const [submissions, examSubmissions] = await Promise.all([
    Submission.find({ studentId }).populate({
      path: 'assignmentId',
      populate: { path: 'courseId', select: 'name' },
    }),
    ExamSubmission.find({ studentId }).populate({
      path: 'examId',
      populate: { path: 'courseId', select: 'name' },
    }),
  ]);

  const assignmentResults: StudentResult[] = submissions.map((s: any) => {
    const maxScore = s.assignmentId?.maxScore || s.assignmentId?.totalPoints;
    return {
      id: s._id.toString(),
      type: 'ASSIGNMENT',
      title: s.assignmentId?.title || 'Assignment',
      courseId: s.assignmentId?.courseId?._id?.toString(),
      courseName: s.assignmentId?.courseId?.name,
      score: s.score,
      maxScore,
      status: computeCompetency(s.score, maxScore),
      feedback: s.feedback,
      fileUrl: s.fileUrl,
      submittedAt: s.submittedAt,
      gradedAt: s.gradedAt,
    };
  });

  const examResults: StudentResult[] = examSubmissions.map((s: any) => {
    const maxScore = s.examId?.maxScore;
    return {
      id: s._id.toString(),
      type: 'EXAM',
      title: s.examId?.title || 'Exam',
      courseId: s.examId?.courseId?._id?.toString(),
      courseName: s.examId?.courseId?.name,
      score: s.score,
      maxScore,
      status: computeCompetency(s.score, maxScore),
      feedback: s.feedback,
      fileUrl: s.fileUrl,
      submittedAt: s.submittedAt,
      gradedAt: s.gradedAt,
    };
  });

  return [...assignmentResults, ...examResults].sort(
    (a, b) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime()
  );
}
