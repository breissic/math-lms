import { useParams } from 'react-router-dom';

export function TeacherClass() {
  const { classId } = useParams();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Class {classId}</h1>
      <p className="text-gray-500">Class details will appear here. (TODO: implement)</p>
    </div>
  );
}
