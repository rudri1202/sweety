import { ReportView } from '../components/ReportView.jsx';

export default function ReportsPage() {
  return (
    <>
      <div className="page-head">
        <h1>Reports</h1>
      </div>
      <ReportView basePath="/reports" />
    </>
  );
}
