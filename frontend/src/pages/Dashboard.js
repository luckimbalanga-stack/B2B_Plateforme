import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Row, 
  Col, 
  Statistic, 
  List, 
  Avatar, 
  Tag, 
  Button, 
  Spin,
  Alert,
  Typography
} from 'antd';
import {
  WifiOutlined,
  BarChartOutlined,
  CheckCircleOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
} from '@ant-design/icons';
import { routerService, monitoringService } from '../services/api';
import { formatTimestamp } from '../utils/format';

const { Title, Text } = Typography;

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [routers, setRouters] = useState([]);
  const [activeSessions, setActiveSessions] = useState([]);
  const [stats, setStats] = useState({
    totalRouters: 0,
    activeRouters: 0,
    monitoredInterfaces: 0,
    totalTrafficData: 0,
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Charger les routeurs
      const routersResponse = await routerService.getAll();
      const routersData = Array.isArray(routersResponse?.data) ? routersResponse.data : [];
      setRouters(routersData);

      // Charger les sessions actives
      const sessionsResponse = await monitoringService.getAll({ is_active: true });
      const sessionsData = Array.isArray(sessionsResponse?.data) ? sessionsResponse.data : [];
      setActiveSessions(sessionsData);

      // Calculer les statistiques
      const totalRouters = routersData.length;
      const activeRouters = routersData.filter(r => r?.is_active).length;
      const monitoredInterfaces = routersData.reduce((sum, router) => {
        const interfaces = Array.isArray(router?.interfaces) ? router.interfaces : [];
        return sum + interfaces.filter(i => i?.is_monitored).length;
      }, 0);

      setStats({
        totalRouters,
        activeRouters,
        monitoredInterfaces,
        totalTrafficData: 0, // À implémenter avec une API dédiée
      });

    } catch (error) {
      console.error('Erreur lors du chargement du tableau de bord:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartMonitoring = async (routerId) => {
    try {
      await routerService.startMonitoring(routerId);
      loadDashboardData(); // Recharger les données
    } catch (error) {
      console.error('Erreur lors du démarrage du monitoring:', error);
    }
  };

  const handleStopMonitoring = async (routerId) => {
    try {
      await routerService.stopMonitoring(routerId);
      loadDashboardData(); // Recharger les données
    } catch (error) {
      console.error('Erreur lors de l\'arrêt du monitoring:', error);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <Title level={2}>Tableau de bord</Title>
        <Text type="secondary">
          Vue d'ensemble du monitoring des routeurs
        </Text>
      </div>

      {/* Statistiques générales */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Routeurs total"
              value={stats.totalRouters}
              prefix={<WifiOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Routeurs actifs"
              value={stats.activeRouters}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Interfaces monitorées"
              value={stats.monitoredInterfaces}
              prefix={<BarChartOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Sessions actives"
              value={activeSessions.length}
              prefix={<PlayCircleOutlined />}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        {/* Liste des routeurs */}
        <Col xs={24} lg={16}>
          <Card title="Routeurs" extra={<Button onClick={loadDashboardData}>Actualiser</Button>}>
            <List
              itemLayout="horizontal"
              dataSource={routers || []}
                renderItem={(router) => {
                  if (!router) return null;
                const isMonitoring = (activeSessions || []).some(session => session && session.router === router.id);
                const statusColor = router.is_active ? 'success' : 'error';
                const statusText = router.is_active ? 'Actif' : 'Inactif';
                
                return (
                  <List.Item
                    actions={[
                      isMonitoring ? (
                        <Button
                          key="stop"
                          type="primary"
                          danger
                          icon={<PauseCircleOutlined />}
                          onClick={() => handleStopMonitoring(router.id)}
                        >
                          Arrêter
                        </Button>
                      ) : (
                        <Button
                          key="start"
                          type="primary"
                          icon={<PlayCircleOutlined />}
                          onClick={() => handleStartMonitoring(router.id)}
                          disabled={!router.is_active}
                        >
                          Démarrer
                        </Button>
                      ),
                    ]}
                  >
                    <List.Item.Meta
                      avatar={
                        <Avatar 
                          style={{ backgroundColor: router.is_active ? '#52c41a' : '#ff4d4f' }}
                          icon={<WifiOutlined />}
                        />
                      }
                      title={
                        <div>
                          {router.name}
                          <Tag color={statusColor} style={{ marginLeft: 8 }}>
                            {statusText}
                          </Tag>
                          {isMonitoring && (
                            <Tag color="blue" style={{ marginLeft: 8 }}>
                              Monitoring actif
                            </Tag>
                          )}
                        </div>
                      }
                      description={
                        <div>
                          <div>IP: {router.ip_address}</div>
                          <div>SNMP: {router.snmp_version}</div>
                          <div>Interfaces: {router.interfaces?.length || 0}</div>
                        </div>
                      }
                    />
                  </List.Item>
                );
              }}
            />
          </Card>
        </Col>

        {/* Sessions de monitoring actives */}
        <Col xs={24} lg={8}>
          <Card title="Sessions de monitoring actives">
            {(activeSessions || []).length === 0 ? (
              <Alert
                message="Aucune session active"
                description="Aucun routeur n'est actuellement en cours de monitoring."
                type="info"
                showIcon
              />
            ) : (
              <List
                size="small"
                dataSource={activeSessions || []}
                renderItem={(session) => {
                  if (!session) return null;
                  return (
                  <List.Item>
                    <List.Item.Meta
                      avatar={
                        <Avatar 
                          style={{ backgroundColor: '#52c41a' }}
                          icon={<PlayCircleOutlined />}
                        />
                      }
                      title={session?.router_name || 'Routeur inconnu'}
                      description={
                        <div>
                          <div>Début: {formatTimestamp(session?.started_at)}</div>
                          <div>Intervalle: {session?.collection_interval || 0}s</div>
                          <div>Succès: {session?.success_rate?.toFixed(1) || '0.0'}%</div>
                        </div>
                      }
                    />
                  </List.Item>
                  );
                }}
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
