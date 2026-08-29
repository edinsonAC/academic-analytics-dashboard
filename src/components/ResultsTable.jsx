function ResultsTable({ data }) {
  return (
    <div style={{ padding: "20px" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ backgroundColor: "#f5f5f5" }}>
            <th style={thStyle}>Estudiante</th>
            <th style={thStyle}>Ejercicio</th>
            <th style={thStyle}>Score</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={index} style={{ borderBottom: "1px solid #ddd" }}>
              <td style={tdStyle}>{row.student_name}</td>
              <td style={tdStyle}>{row.exercise_name}</td>
              <td style={tdStyle}>
                {row.score === "Not Submitted" ? "❌" : row.score}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const thStyle = {
  textAlign: "left",
  padding: "10px",
};

const tdStyle = {
  padding: "10px",
};

export default ResultsTable;