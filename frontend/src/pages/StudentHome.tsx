import { useAuth } from '../auth';

export function StudentHome() {
  const { user, logout } = useAuth();

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">My Assignments</h1>
        <div className="flex items-center gap-4">
          <span className="text-gray-600">{user?.name}</span>
          <button onClick={logout} className="text-sm text-red-600 hover:underline">Logout</button>
        </div>
      </div>
      <p className="text-gray-500">Assignments will appear here. (TODO: implement)</p>
    </div>
  );
}
