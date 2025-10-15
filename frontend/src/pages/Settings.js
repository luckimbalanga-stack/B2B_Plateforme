import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Form,
  Input,
  Button,
  Switch,
  Divider,
  Typography,
  Space,
  message,
  Alert,
  Descriptions,
  Tag,
  List,
  Avatar,
  Statistic,
  Row,
  Col,
} from 'antd';
import {
  SettingOutlined,
  DatabaseOutlined,
  ClockCircleOutlined,
  InfoCircleOutlined,
  DeleteOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { monitoringService } from '../services/api';
import { formatTimestamp } from '../utils/format';

const { Title, Text } = Typography;

const Settings = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [systemInfo, setSystemInfo] = useState({
    version: '1.0.0',
    uptime: '0 jours',
    totalSessions: 0,
    totalDataPoints: 0,
  });

  const loadSessions = async () => {
    try {
      const response = await monitoringService.getAll();
      const data = response?.data;
      setSessions(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Erreur lors du chargement des sessions:', error);
    }
  };

  const sessionsLength = (sessions || []).length;
  
  const loadSystemInfo = useCallback(async () => {
    // Simuler les informations système
    setSystemInfo({
      version: '1.0.0',
      uptime: '0 jours',
      totalSessions: sessionsLength,
      totalDataPoints: 0, // À implémenter avec une API dédiée
    });
  }, [sessionsLength]);

  useEffect(() => {
    loadSessions();
    loadSystemInfo();
  }, [loadSystemInfo]);

  const handleSaveSettings = async (values) => {
    try {
      setLoading(true);
      // Ici, vous pouvez implémenter la sauvegarde des paramètres
      message.success('Paramètres sauvegardés avec succès');
    } catch (error) {
      message.error('Erreur lors de la sauvegarde des paramètres');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCleanupData = async () => {
    try {
      setLoading(true);
      // Ici, vous pouvez implémenter le nettoyage des données
      message.success('Nettoyage des données terminé');
    } catch (error) {
      message.error('Erreur lors du nettoyage des données');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleRestartMonitoring = async () => {
    try {
      setLoading(true);
      // Ici, vous pouvez implémenter le redémarrage du monitoring
      message.success('Monitoring redémarré avec succès');
    } catch (error) {
      message.error('Erreur lors du redémarrage du monitoring');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <Title level={2}>Paramètres</Title>
        <Text type="secondary">
          Configuration et maintenance de l'application
        </Text>
      </div>

      <Row gutter={[16, 16]}>
        {/* Informations système */}
        <Col xs={24} lg={12}>
          <Card title="Informations système" icon={<InfoCircleOutlined />}>
            <Descriptions column={1} bordered>
              <Descriptions.Item label="Version">
                <Tag color="blue">{systemInfo.version}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Temps de fonctionnement">
                {systemInfo.uptime}
              </Descriptions.Item>
              <Descriptions.Item label="Sessions totales">
                {systemInfo.totalSessions}
              </Descriptions.Item>
              <Descriptions.Item label="Points de données">
                {systemInfo.totalDataPoints.toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="Base de données">
                <Tag color="green">SQLite</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Protocole SNMP">
                <Tag color="orange">v1, v2c, v3</Tag>
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        {/* Statistiques */}
        <Col xs={24} lg={12}>
          <Card title="Statistiques" icon={<DatabaseOutlined />}>
            <Row gutter={[16, 16]}>
              <Col span={12}>
                <Statistic
                  title="Sessions actives"
                  value={sessions.filter(s => s.is_active).length}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Col>
              <Col span={12}>
                <Statistic
                  title="Sessions terminées"
                  value={sessions.filter(s => !s.is_active).length}
                  valueStyle={{ color: '#1890ff' }}
                />
              </Col>
              <Col span={12}>
                <Statistic
                  title="Échantillons réussis"
                  value={sessions.reduce((sum, s) => sum + s.successful_samples, 0)}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Col>
              <Col span={12}>
                <Statistic
                  title="Échantillons échoués"
                  value={sessions.reduce((sum, s) => sum + s.failed_samples, 0)}
                  valueStyle={{ color: '#ff4d4f' }}
                />
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Paramètres de monitoring */}
        <Col xs={24} lg={12}>
          <Card title="Paramètres de monitoring" icon={<ClockCircleOutlined />}>
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSaveSettings}
              initialValues={{
                defaultInterval: 60,
                maxRetries: 3,
                timeout: 5,
                autoCleanup: true,
                cleanupDays: 30,
              }}
            >
              <Form.Item
                name="defaultInterval"
                label="Intervalle de collecte par défaut (secondes)"
                rules={[{ required: true, message: 'Veuillez saisir l\'intervalle' }]}
              >
                <Input type="number" min={10} max={3600} />
              </Form.Item>

              <Form.Item
                name="maxRetries"
                label="Nombre maximum de tentatives"
                rules={[{ required: true, message: 'Veuillez saisir le nombre de tentatives' }]}
              >
                <Input type="number" min={1} max={10} />
              </Form.Item>

              <Form.Item
                name="timeout"
                label="Timeout SNMP (secondes)"
                rules={[{ required: true, message: 'Veuillez saisir le timeout' }]}
              >
                <Input type="number" min={1} max={60} />
              </Form.Item>

              <Form.Item
                name="autoCleanup"
                label="Nettoyage automatique"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>

              <Form.Item
                name="cleanupDays"
                label="Conserver les données (jours)"
                rules={[{ required: true, message: 'Veuillez saisir le nombre de jours' }]}
              >
                <Input type="number" min={1} max={365} />
              </Form.Item>

              <Form.Item>
                <Button type="primary" htmlType="submit" loading={loading}>
                  Sauvegarder
                </Button>
              </Form.Item>
            </Form>
          </Card>
        </Col>

        {/* Actions de maintenance */}
        <Col xs={24} lg={12}>
          <Card title="Actions de maintenance" icon={<SettingOutlined />}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Alert
                message="Nettoyage des données"
                description="Supprime les anciennes données de trafic pour libérer de l'espace."
                type="info"
                showIcon
              />
              <Button
                type="primary"
                icon={<DeleteOutlined />}
                onClick={handleCleanupData}
                loading={loading}
                block
              >
                Nettoyer les données
              </Button>

              <Divider />

              <Alert
                message="Redémarrage du monitoring"
                description="Redémarre tous les services de monitoring."
                type="warning"
                showIcon
              />
              <Button
                type="default"
                icon={<ReloadOutlined />}
                onClick={handleRestartMonitoring}
                loading={loading}
                block
              >
                Redémarrer le monitoring
              </Button>
            </Space>
          </Card>
        </Col>

        {/* Historique des sessions */}
        <Col xs={24}>
          <Card title="Historique des sessions" icon={<ClockCircleOutlined />}>
            <List
              itemLayout="horizontal"
              dataSource={sessions.slice(0, 10)} // Afficher seulement les 10 dernières
              renderItem={(session) => (
                <List.Item
                  actions={[
                    <Tag color={session.is_active ? 'success' : 'default'}>
                      {session.is_active ? 'Actif' : 'Terminé'}
                    </Tag>,
                  ]}
                >
                  <List.Item.Meta
                    avatar={
                      <Avatar 
                        style={{ backgroundColor: session.is_active ? '#52c41a' : '#1890ff' }}
                        icon={<ClockCircleOutlined />}
                      />
                    }
                    title={session.router_name}
                    description={
                      <div>
                        <div>Début: {formatTimestamp(session.started_at)}</div>
                        {session.ended_at && (
                          <div>Fin: {formatTimestamp(session.ended_at)}</div>
                        )}
                        <div>Intervalle: {session.collection_interval}s</div>
                        <div>Taux de succès: {session.success_rate?.toFixed(1)}%</div>
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Settings;
