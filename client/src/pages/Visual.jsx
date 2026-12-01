import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import Header from '../components/Header.jsx';
import { getExpenses } from '../api.js';
import { money, padding } from '../utils.js';
import '../index.css';
const COLORS = ['rgb(34, 130, 34)', 'rgb(37, 37, 221)', 'rgb(211, 214, 62)', 'rgb(244, 81, 63)', 'rgb(181, 89, 221)', 'rgb(24, 133, 111)', 'rgb(241, 143, 77)', 'rgb(53, 210, 221)'];

export default function Visual() {
  const navigate = useNavigate();
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${padding(now.getMonth() + 1)}`;
  const [expenses, setExpenses] = useState([]);
  const [error, setError] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(thisMonth);
  const [chartType, setChartType] = useState('pie');
  const [selectedCategory, setSelectedCategory] = useState(''); 
  const year = Number(selectedMonth.slice(0, 4));
  const month = Number(selectedMonth.slice(5, 7));

  useEffect(() => {
    getExpenses().then(setExpenses).catch((e) => setError(e.message));
  }, []);

  //month selection arrows
  const shiftMonth = (change) => {
    const d = new Date(year, month - 1 + change, 1);
    setSelectedMonth(`${d.getFullYear()}-${padding(d.getMonth() + 1)}`);
  };

  //month selection textbox
  const handleMonthInput = (e) => {
    if (e.target.value) {
      setSelectedMonth(e.target.value);
    }
  };
  
  const pickCategory = (name) => setSelectedCategory(selectedCategory === name ? '' : name);
  const monthExpenses = expenses.filter((e) => e.expense_date.slice(0, 7) === selectedMonth);

  let monthTotal = 0;
  const totals = {};
  for (const e of monthExpenses) {
    monthTotal += e.amount;
    totals[e.category] = (totals[e.category] || 0) + e.amount;
  }


  const categoryData = Object.keys(totals).sort().map((name) => ({
    name: name,
    total: Number(totals[name].toFixed(2)),
  }));


  const allCategories = [...new Set(expenses.map((e) => e.category))].sort();
  const colorOf = (name) => COLORS[allCategories.indexOf(name) % COLORS.length];

  //6 month data trend
  const trendData = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(year, month - 1 - i, 1);
    const key = `${d.getFullYear()}-${padding(d.getMonth() + 1)}`;
    let total = 0;
    for (const e of expenses) {
      if (e.expense_date.slice(0, 7) === key && (!selectedCategory || e.category === selectedCategory)) {
        total += e.amount;
      }
    }
    trendData.push({ month: key, total: Number(total.toFixed(2)) });
  }

  const categoryExpenses = monthExpenses.filter((e) => e.category === selectedCategory);
  const categoryTotal = totals[selectedCategory] || 0;
  const percent = monthTotal > 0 ? (categoryTotal / monthTotal) * 100 : 0;

  const toggleStyle = (type) => ({ backgroundColor: chartType === type ? 'rgb(34, 130, 34)' : 'rgb(44, 44, 56)' });

  const cells = categoryData.map((c) => (
    <Cell key={c.name} fill={colorOf(c.name)} stroke={c.name === selectedCategory ? 'black' : 'white'} strokeWidth={3} />
  ));
  const clickCategory = (data, index) => pickCategory(categoryData[index].name);

  return (
    <div>
      <Header />
      <div className="overview">
        <h2>Spending Visualization</h2>
        {error && <p style={{ color: 'red' }}>{error}</p>}

        <div className="month-selection">
          <button onClick={() => shiftMonth(-1)} title="Previous month">&lt;</button>{' '}
          <label>Select Month: </label>
          <input type="month" value={selectedMonth} onChange={handleMonthInput} />{' '}
          <button onClick={() => shiftMonth(1)} title="Next month">&gt;</button>
        </div>

        <div className="summary">
          <h3>Total Spending</h3>
          <h2>{money(monthTotal)}</h2>
          {selectedCategory && (
            <>
              <h3>{selectedCategory}</h3>
              <h2>{money(categoryTotal)} ({percent.toFixed(1)}% of expenses for selected month)</h2>
            </>
          )}
        </div>

        <div className="category-section">
          <h3>Spending by Category</h3>
          <div className="month-selection">
            <button style={toggleStyle('pie')} onClick={() => setChartType('pie')}>Pie Chart</button>{' '}
            <button style={toggleStyle('bar')} onClick={() => setChartType('bar')}>Bar Chart</button>
          </div>

          {categoryData.length === 0 ? (
            <p>No expenses found for this month.</p>
          ) : (
            <>
              <p>Click a slice or bar to see the expenses in that category.</p>
              <ResponsiveContainer width="100%" height={300}>
                {chartType === 'pie' ? (
                  <PieChart>
                    <Pie data={categoryData} dataKey="total" nameKey="name" onClick={clickCategory}
                      label={(p) => `${p.name} ${(p.percent * 100).toFixed(0)}%`}>
                      {cells}
                    </Pie>
                    <Tooltip formatter={(value) => money(value)} />
                    <Legend onClick={(item) => pickCategory(item.value)} />
                  </PieChart>
                ) : (
                  <BarChart data={categoryData}>
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(value) => money(value)} />
                    <Bar dataKey="total" onClick={clickCategory}>{cells}</Bar>
                  </BarChart>
                )}
              </ResponsiveContainer>
            </>
          )}
        </div>

        {selectedCategory && (
          <div className="category-section">
            <h3>{selectedCategory} Expenses</h3>
            {categoryExpenses.length === 0 && <p>No {selectedCategory} expenses this month.</p>}

            {categoryExpenses.map((e) => (
              <div className="expense-item" key={e.id}>
                <div>
                  <strong>{money(e.amount)}</strong>
                  <p>{e.description || 'No description'}</p>
                </div>

                <div className="expense-actions">
                  <span>{e.expense_date}</span>
                  <button onClick={() => navigate(`/edit-entry/${e.id}`)}>Edit</button>
                </div>
              </div>
            ))}

            <div className="month-selection">
              <button onClick={() => setSelectedCategory('')}>Clear Category</button>
            </div>
          </div>
        )}

        <div className="category-section">
          <h3>Last 6 Months {selectedCategory && `(${selectedCategory})`}</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={trendData}>
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => money(value)} />
              <Bar dataKey="total">
                //The highlited month is green, other months are dimmer
                {trendData.map((t) => <Cell key={t.month} fill={t.month === selectedMonth ? 'rgb(34, 130, 34)' : 'rgb(168, 213, 173)'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
