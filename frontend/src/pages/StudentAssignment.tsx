import { useParams } from 'react-router-dom';

export function StudentAssignment() {
  const { assignmentId } = useParams();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Assignment {assignmentId}</h1>
      <p className="text-gray-500">Problems will appear here. (TODO: implement)</p>
    </div>
  );
}
