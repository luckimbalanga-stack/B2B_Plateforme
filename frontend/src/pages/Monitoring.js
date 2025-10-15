import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Row,
  Col,
  Select,
  Button,
  Spin,
  Alert,
  Typography,
  Space,
  Tag,
  Statistic,
  List,
  Avatar,
} from 'antd';
import {
  BarChartOutlined,
  WifiOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { routerService, trafficService } from '../services/api';
import { formatBits, formatDataRate } from '../utils/format';

const { Title, Text } = Typography;
const { Option } = Select;

const Monitoring = () => {
  const [routers, setRouters] = useState([]);
  const [selectedRouter, setSelectedRouter] = useState(null);
  const [selectedInterface, setSelectedInterface] = useState(null);
  const [trafficData, setTrafficData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [timeRange, setTimeRange] = useState(24);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const loadRouters = async () => {
    try {
      const response = await routerService.getAll();
      const data = response?.data;
      const routersData = Array.isArray(data) ? data : [];
      setRouters(routersData);
      if (routersData.length > 0) {
        setSelectedRouter(routersData[0]);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des routeurs:', error);
    }
  };

  const loadTrafficData = useCallback(async () => {
    if (!selectedRouter) return;

    try {
      setLoading(true);
      const params = {
        hours: timeRange,
      };

      if (selectedInterface) {
        params.interface = selectedInterface;
      } else {
        params.router = selectedRouter.id;
      }

      const response = await trafficService.getAggregated(params);
      const data = response?.data;
      setTrafficData(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Erreur lors du chargement des données de trafic:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedRouter, selectedInterface, timeRange]);

  useEffect(() => {
    loadRouters();
  }, []);

  useEffect(() => {
    if (selectedRouter) {
      loadTrafficData();
    }
  }, [selectedRouter, selectedInterface, timeRange, loadTrafficData]);

  useEffect(() => {
    let interval;
    if (autoRefresh) {
      interval = setInterval(() => {
        loadTrafficData();
      }, 30000); // Actualiser toutes les 30 secondes
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh, selectedRouter, selectedInterface, timeRange, loadTrafficData]);

  const handleRouterChange = (routerId) => {
    const router = (routers || []).find(r => r.id === routerId);
    setSelectedRouter(router);
    setSelectedInterface(null);
  };

  const handleInterfaceChange = (interfaceId) => {
    setSelectedInterface(interfaceId);
  };

  const handleTimeRangeChange = (hours) => {
    setTimeRange(hours);
  };

  const toggleAutoRefresh = () => {
    setAutoRefresh(!autoRefresh);
  };

  const formatChartData = (data) => {
    return (data || []).map(item => ({
      ...(item || {}),
      timestamp: item?.timestamp ? new Date(item.timestamp).toLocaleTimeString('fr-FR') : '',
      bits_in_rate: Math.round(item?.bits_in_rate || 0),
      bits_out_rate: Math.round(item?.bits_out_rate || 0),
    }));
  };

  const getRouterStats = () => {
    if (!selectedRouter) return null;

    const totalInterfaces = selectedRouter.interfaces?.length || 0;
    const activeInterfaces = selectedRouter.interfaces?.filter(i => i.status === 'up').length || 0;
    const monitoredInterfaces = selectedRouter.interfaces?.filter(i => i.is_monitored).length || 0;

    return {
      totalInterfaces,
      activeInterfaces,
      monitoredInterfaces,
    };
  };

  const getLatestTrafficData = () => {
    if (trafficData.length === 0) return null;

    const latest = trafficData[trafficData.length - 1];
    return {
      bits_in_rate: latest.bits_in_rate,
      bits_out_rate: latest.bits_out_rate,
      bytes_in_rate: latest.bytes_in_rate,
      bytes_out_rate: latest.bytes_out_rate,
    };
  };

  const stats = getRouterStats();
  const latestTraffic = getLatestTrafficData();

  return (
    <div>
      <div className="page-header">
        <Title level={2}>Monitoring en temps réel</Title>
        <Text type="secondary">
          Surveillance du trafic réseau des routeurs
        </Text>
      </div>

      {/* Contrôles */}
      <Card style={{ marginBottom: 24 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={8} md={6}>
            <Text strong>Routeur:</Text>
            <Select
              style={{ width: '100%', marginTop: 8 }}
              value={selectedRouter?.id}
              onChange={handleRouterChange}
              placeholder="Sélectionner un routeur"
            >
              {routers.map(router => (
                <Option key={router.id} value={router.id}>
                  {router.name} ({router.ip_address})
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={8} md={6}>
            <Text strong>Interface:</Text>
            <Select
              style={{ width: '100%', marginTop: 8 }}
              value={selectedInterface}
              onChange={handleInterfaceChange}
              placeholder="Toutes les interfaces"
              allowClear
            >
              {selectedRouter?.interfaces?.map(interface_ => (
                <Option key={interface_.id} value={interface_.id}>
                  {interface_.name}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={8} md={6}>
            <Text strong>Période:</Text>
            <Select
              style={{ width: '100%', marginTop: 8 }}
              value={timeRange}
              onChange={handleTimeRangeChange}
            >
              <Option value={1}>1 heure</Option>
              <Option value={6}>6 heures</Option>
              <Option value={24}>24 heures</Option>
              <Option value={168}>7 jours</Option>
            </Select>
          </Col>
          <Col xs={24} sm={8} md={6}>
            <Space>
              <Button
                icon={<ReloadOutlined />}
                onClick={loadTrafficData}
                loading={loading}
              >
                Actualiser
              </Button>
              <Button
                type={autoRefresh ? 'primary' : 'default'}
                icon={autoRefresh ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
                onClick={toggleAutoRefresh}
              >
                {autoRefresh ? 'Arrêter' : 'Auto'}
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {selectedRouter ? (
        <>
          {/* Statistiques du routeur */}
          {stats && (
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
              <Col xs={24} sm={8} md={6}>
                <Card>
                  <Statistic
                    title="Interfaces total"
                    value={stats.totalInterfaces}
                    prefix={<WifiOutlined />}
                    valueStyle={{ color: '#1890ff' }}
                  />
                </Card>
              </Col>
              <Col xs={24} sm={8} md={6}>
                <Card>
                  <Statistic
                    title="Interfaces actives"
                    value={stats.activeInterfaces}
                    prefix={<BarChartOutlined />}
                    valueStyle={{ color: '#52c41a' }}
                  />
                </Card>
              </Col>
              <Col xs={24} sm={8} md={6}>
                <Card>
                  <Statistic
                    title="Interfaces monitorées"
                    value={stats.monitoredInterfaces}
                    prefix={<BarChartOutlined />}
                    valueStyle={{ color: '#722ed1' }}
                  />
                </Card>
              </Col>
              <Col xs={24} sm={8} md={6}>
                <Card>
                  <Statistic
                    title="Données collectées"
                    value={trafficData.length}
                    prefix={<BarChartOutlined />}
                    valueStyle={{ color: '#fa8c16' }}
                  />
                </Card>
              </Col>
            </Row>
          )}

          {/* Données de trafic actuelles */}
          {latestTraffic && (
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
              <Col xs={24} sm={12} md={6}>
                <Card>
                  <Statistic
                    title="Trafic reçu (bits/s)"
                    value={formatDataRate(latestTraffic.bits_in_rate, 'bits')}
                    valueStyle={{ color: '#52c41a' }}
                  />
                </Card>
              </Col>
              <Col xs={24} sm={12} md={6}>
                <Card>
                  <Statistic
                    title="Trafic envoyé (bits/s)"
                    value={formatDataRate(latestTraffic.bits_out_rate, 'bits')}
                    valueStyle={{ color: '#1890ff' }}
                  />
                </Card>
              </Col>
              <Col xs={24} sm={12} md={6}>
                <Card>
                  <Statistic
                    title="Trafic reçu (octets/s)"
                    value={formatDataRate(latestTraffic.bytes_in_rate, 'bytes')}
                    valueStyle={{ color: '#52c41a' }}
                  />
                </Card>
              </Col>
              <Col xs={24} sm={12} md={6}>
                <Card>
                  <Statistic
                    title="Trafic envoyé (octets/s)"
                    value={formatDataRate(latestTraffic.bytes_out_rate, 'bytes')}
                    valueStyle={{ color: '#1890ff' }}
                  />
                </Card>
              </Col>
            </Row>
          )}

          {/* Graphique de trafic */}
          <Card title="Graphique de trafic" className="chart-container">
            {loading ? (
              <div className="loading-container">
                <Spin size="large" />
              </div>
            ) : trafficData.length === 0 ? (
              <Alert
                message="Aucune donnée disponible"
                description="Aucune donnée de trafic n'est disponible pour la période sélectionnée."
                type="info"
                showIcon
              />
            ) : (
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={formatChartData(trafficData)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="timestamp" />
                  <YAxis />
                  <Tooltip
                    formatter={(value, name) => [
                      formatDataRate(value, name.includes('bits') ? 'bits' : 'bytes'),
                      name === 'bits_in_rate' ? 'Trafic reçu (bits/s)' :
                      name === 'bits_out_rate' ? 'Trafic envoyé (bits/s)' :
                      name === 'bytes_in_rate' ? 'Trafic reçu (octets/s)' :
                      'Trafic envoyé (octets/s)'
                    ]}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="bits_in_rate"
                    stroke="#52c41a"
                    strokeWidth={2}
                    name="bits_in_rate"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="bits_out_rate"
                    stroke="#1890ff"
                    strokeWidth={2}
                    name="bits_out_rate"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </Card>

          {/* Liste des interfaces */}
          {selectedRouter.interfaces && (
            <Card title="Interfaces du routeur">
              <List
                itemLayout="horizontal"
                dataSource={selectedRouter.interfaces || []}
                renderItem={(interface_) => {
                  if (!interface_) return null;
                  return (
                  <List.Item
                    actions={[
                      <Tag color={interface_?.status === 'up' ? 'success' : 'error'}>
                        {interface_?.status === 'up' ? 'Actif' : 'Inactif'}
                      </Tag>,
                      <Tag color={interface_?.is_monitored ? 'success' : 'default'}>
                        {interface_?.is_monitored ? 'Monitoré' : 'Non monitoré'}
                      </Tag>,
                    ]}
                  >
                    <List.Item.Meta
                      avatar={<Avatar icon={<WifiOutlined />} />}
                      title={interface_?.name || 'Interface inconnue'}
                      description={
                        <div>
                          <div>Type: {interface_?.interface_type || 'Inconnu'}</div>
                          <div>Description: {interface_?.description || 'Aucune'}</div>
                          {interface_?.speed && (
                            <div>Vitesse: {formatBits(interface_.speed)}</div>
                          )}
                        </div>
                      }
                    />
                  </List.Item>
                  );
                }}
              />
            </Card>
          )}
        </>
      ) : (
        <Alert
          message="Aucun routeur sélectionné"
          description="Veuillez sélectionner un routeur pour afficher les données de monitoring."
          type="info"
          showIcon
        />
      )}
    </div>
  );
};

export default Monitoring;
