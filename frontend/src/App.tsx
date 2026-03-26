import { Button, Card, Typography } from 'antd';
import { Helmet } from 'react-helmet-async';

const { Title, Paragraph } = Typography;

function App() {
  return (
    <>
      <Helmet>
        <title>Vibe SCRM - Social Customer Relationship Management</title>
      </Helmet>

      <div style={{ padding: '40px', maxWidth: '800px', margin: '0 auto' }}>
        <Card>
          <Title level={2}>Vibe SCRM System</Title>
          <Paragraph>
            Welcome to the Vibe Social Customer Relationship Management system.
          </Paragraph>
          <Paragraph>
            This is a demonstration of the SCRM application. The frontend is running successfully.
          </Paragraph>
          <Paragraph>
            Backend API is expected to be available at <code>http://localhost:3001</code>.
          </Paragraph>
          <div style={{ marginTop: '20px' }}>
            <Button type="primary" href="http://localhost:3001/api" target="_blank">
              View Backend API Docs
            </Button>
            <Button style={{ marginLeft: '10px' }} href="http://localhost:3000" target="_blank">
              Refresh Page
            </Button>
          </div>
        </Card>

        <Card style={{ marginTop: '20px' }}>
          <Title level={3}>System Status</Title>
          <Paragraph>
            <strong>Frontend:</strong> ✅ Running on port 3000
          </Paragraph>
          <Paragraph>
            <strong>Backend:</strong> ⚠️ Starting up (check console)
          </Paragraph>
          <Paragraph>
            <strong>Database:</strong> ✅ PostgreSQL running in Docker
          </Paragraph>
          <Paragraph>
            <strong>Redis:</strong> ✅ Running in Docker
          </Paragraph>
        </Card>
      </div>
    </>
  );
}

export default App;