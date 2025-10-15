import React, { useState, useEffect } from 'react';
import {
  Card,
  Button,
  Table,
  Modal,
  Form,
  Input,
  Select,
  Switch,
  Space,
  Tag,
  message,
  Popconfirm,
  Drawer,
  Descriptions,
  Spin,
  Typography,
  Divider,
  Row,
  Col,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  WifiOutlined,
  SettingOutlined,
  LoadingOutlined,
} from '@ant-design/icons';
import { routerService, interfaceService } from '../services/api';
import { formatSNMPVersion, formatTimestamp } from '../utils/format';
import SNMPForm from '../components/SNMPForm';

const { Title, Text } = Typography;
const { Option } = Select;

const Routers = () => {
  const [routers, setRouters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedRouter, setSelectedRouter] = useState(null);
  const [form] = Form.useForm();
  const [interfaces, setInterfaces] = useState([]);
  const [interfacesLoading, setInterfacesLoading] = useState(false);

  useEffect(() => {
    loadRouters();
  }, []);

  const loadRouters = async () => {
    try {
      setLoading(true);
      const response = await routerService.getAll();
      const data = response?.data;
      setRouters(Array.isArray(data) ? data : []);
    } catch (error) {
      message.error('Erreur lors du chargement des routeurs');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setSelectedRouter(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (router) => {
    setSelectedRouter(router);
    form.setFieldsValue({
      ...(router || {}),
      // Ne pas inclure les mots de passe dans le formulaire
      auth_password: '',
      priv_password: '',
    });
    setModalVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await routerService.delete(id);
      message.success('Routeur supprimé avec succès');
      loadRouters();
    } catch (error) {
      message.error('Erreur lors de la suppression du routeur');
      console.error(error);
    }
  };

  const handleSubmit = async (values) => {
    try {
      // Validation côté frontend
      if (!values.snmp_version) {
        message.error('Veuillez sélectionner une version SNMP');
        return;
      }
      
      if (values.snmp_version === 'v3') {
        if (!values.username || !values.auth_protocol || !values.auth_password) {
          message.error('Veuillez remplir tous les champs requis pour SNMP v3');
          return;
        }
      } else if (values.snmp_version === 'v1' || values.snmp_version === 'v2c') {
        if (!values.community) {
          message.error('Veuillez saisir le community string pour SNMP v1/v2c');
          return;
        }
      }
      
      // Nettoyer les données avant envoi
      const cleanedValues = { ...values };
      
      // Supprimer les champs vides pour éviter les erreurs de validation
      if (cleanedValues.snmp_version === 'v1' || cleanedValues.snmp_version === 'v2c') {
        // Pour v1/v2c, supprimer les champs v3
        delete cleanedValues.username;
        delete cleanedValues.auth_protocol;
        delete cleanedValues.auth_password;
        delete cleanedValues.priv_protocol;
        delete cleanedValues.priv_password;
      } else if (cleanedValues.snmp_version === 'v3') {
        // Pour v3, supprimer le champ community
        delete cleanedValues.community;
      }
      
      if (selectedRouter) {
        await routerService.update(selectedRouter.id, cleanedValues);
        message.success('Routeur mis à jour avec succès');
      } else {
        const response = await routerService.create(cleanedValues);
        const newRouter = response.data;
        
        message.success('Routeur créé avec succès. Découverte des interfaces en cours...');
        
        // Afficher une notification de suivi
        message.loading({
          content: 'Découverte automatique des interfaces en cours...',
          duration: 0,
          key: 'discovery'
        });
        
        // Vérifier périodiquement le statut de découverte
        const checkDiscoveryStatus = async () => {
          try {
            const statusResponse = await routerService.getDiscoveryStatus(newRouter.id);
            const status = statusResponse.data;
            
            if (status.interfaces_discovered) {
              message.success({
                content: `Routeur créé et ${status.total_interfaces} interfaces découvertes avec succès`,
                key: 'discovery'
              });
              await loadRouters();
            } else if (status.discovery_in_progress) {
              // Continuer à vérifier
              setTimeout(checkDiscoveryStatus, 2000);
            } else {
              message.warning({
                content: 'Routeur créé mais découverte des interfaces échouée',
                key: 'discovery'
              });
              await loadRouters();
            }
          } catch (error) {
            message.error({
              content: 'Erreur lors de la vérification du statut de découverte',
              key: 'discovery'
            });
            await loadRouters();
          }
        };
        
        // Commencer la vérification après 2 secondes
        setTimeout(checkDiscoveryStatus, 2000);
      }
      setModalVisible(false);
      loadRouters();
    } catch (error) {
      message.error('Erreur lors de la sauvegarde du routeur');
      console.error(error);
    }
  };

  const handleViewDetails = async (router) => {
    setSelectedRouter(router);
    setDrawerVisible(true);
    await loadInterfaces(router.id);
  };

  const loadInterfaces = async (routerId) => {
    try {
      setInterfacesLoading(true);
      const response = await interfaceService.getAll({ router: routerId });
      const data = response?.data;
      setInterfaces(Array.isArray(data) ? data : []);
    } catch (error) {
      message.error('Erreur lors du chargement des interfaces');
      console.error(error);
    } finally {
      setInterfacesLoading(false);
    }
  };

  const handleDiscoverInterfaces = async (routerId) => {
    try {
      await routerService.discoverInterfaces(routerId);
      message.success('Interfaces découvertes avec succès');
      await loadInterfaces(routerId);
    } catch (error) {
      message.error('Erreur lors de la découverte des interfaces');
      console.error(error);
    }
  };

  const handleTestConnection = async (routerId) => {
    try {
      const response = await routerService.testConnection(routerId);
      if (response.data.connected) {
        message.success('Connexion SNMP réussie');
      } else {
        message.error('Connexion SNMP échouée');
      }
    } catch (error) {
      message.error('Erreur lors du test de connexion');
      console.error(error);
    }
  };

  const handleTestConnectionBeforeCreate = async () => {
    try {
      // Valider le formulaire d'abord
      const values = await form.validateFields();
      
      // Tester la connexion avec les valeurs du formulaire
      const response = await routerService.testConnectionParams(values);
      if (response.data.connected) {
        message.success('Test de connexion SNMP réussi ! Vous pouvez créer le routeur.');
      } else {
        message.error('Test de connexion SNMP échoué. Vérifiez vos paramètres.');
      }
    } catch (error) {
      if (error.errorFields) {
        message.error('Veuillez remplir tous les champs requis');
      } else {
        message.error('Erreur lors du test de connexion');
        console.error(error);
      }
    }
  };


  const columns = [
    {
      title: 'Nom',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <div>
          <div style={{ fontWeight: 'bold' }}>{text}</div>
          <div style={{ fontSize: '12px', color: '#666' }}>
            {record.ip_address}
          </div>
        </div>
      ),
    },
    {
      title: 'SNMP',
      dataIndex: 'snmp_version',
      key: 'snmp_version',
      render: (version) => (
        <Tag color="blue">{formatSNMPVersion(version)}</Tag>
      ),
    },
    {
      title: 'Statut',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (isActive, record) => {
        const hasInterfaces = record.interfaces && record.interfaces.length > 0;
        return (
          <Space direction="vertical" size="small">
            <Tag color={isActive ? 'success' : 'error'}>
              {isActive ? 'Actif' : 'Inactif'}
            </Tag>
            {!hasInterfaces && (
              <Tag color="processing" icon={<LoadingOutlined />}>
                Découverte en cours...
              </Tag>
            )}
          </Space>
        );
      },
    },
    {
      title: 'Interfaces',
      dataIndex: 'interfaces',
      key: 'interfaces',
      render: (interfaces) => interfaces?.length || 0,
    },
    {
      title: 'Créé le',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date) => formatTimestamp(date),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button
            type="primary"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetails(record)}
          />
          <Button
            type="default"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          />
          <Button
            type="default"
            size="small"
            icon={<WifiOutlined />}
            onClick={() => handleTestConnection(record.id)}
          />
          <Popconfirm
            title="Êtes-vous sûr de vouloir supprimer ce routeur ?"
            onConfirm={() => handleDelete(record.id)}
            okText="Oui"
            cancelText="Non"
          >
            <Button
              type="primary"
              danger
              size="small"
              icon={<DeleteOutlined />}
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const interfaceColumns = [
    {
      title: 'Nom',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Type',
      dataIndex: 'interface_type',
      key: 'interface_type',
    },
    {
      title: 'Statut',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === 'up' ? 'success' : 'error'}>
          {status === 'up' ? 'Actif' : 'Inactif'}
        </Tag>
      ),
    },
    {
      title: 'Monitoré',
      dataIndex: 'is_monitored',
      key: 'is_monitored',
      render: (isMonitored) => (
        <Tag color={isMonitored ? 'success' : 'default'}>
          {isMonitored ? 'Oui' : 'Non'}
        </Tag>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <Title level={2}>Gestion des routeurs</Title>
        <Text type="secondary">
          Ajouter, modifier et gérer les routeurs à monitorer
        </Text>
      </div>

      <Card
        title="Routeurs"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleAdd}
          >
            Ajouter un routeur
          </Button>
        }
      >
        <Table
          columns={columns}
          dataSource={routers || []}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      {/* Modal pour ajouter/modifier un routeur */}
      <Modal
        title={selectedRouter ? 'Modifier le routeur' : 'Ajouter un routeur'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={900}
        style={{ top: 20 }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          onValuesChange={(changedValues, allValues) => {
            // Réinitialiser les champs SNMP spécifiques quand la version change
            if (changedValues.snmp_version) {
              const fieldsToReset = ['community', 'username', 'auth_protocol', 'auth_password', 'priv_protocol', 'priv_password'];
              fieldsToReset.forEach(field => {
                form.setFieldValue(field, undefined);
              });
            }
          }}
        >
          <Card title="Informations générales" size="small">
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name="name"
                  label="Nom du routeur"
                  rules={[{ required: true, message: 'Veuillez saisir le nom du routeur' }]}
                >
                  <Input placeholder="Ex: Routeur Principal" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="ip_address"
                  label="Adresse IP"
                  rules={[
                    { required: true, message: 'Veuillez saisir l\'adresse IP' },
                    { type: 'string', pattern: /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/, message: 'Adresse IP invalide' }
                  ]}
                >
                  <Input placeholder="192.168.1.1" />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              name="description"
              label="Description"
            >
              <Input.TextArea rows={2} placeholder="Description du routeur" />
            </Form.Item>
          </Card>

          <Card title="Configuration SNMP" size="small" style={{ marginTop: 16 }}>
            <Row gutter={16}>
              <Col span={8}>
                <Form.Item
                  name="snmp_version"
                  label="Version SNMP"
                  rules={[{ required: true, message: 'Veuillez sélectionner la version SNMP' }]}
                >
                  <Select placeholder="Sélectionner la version SNMP">
                    <Option value="v1">SNMP v1</Option>
                    <Option value="v2c">SNMP v2c</Option>
                    <Option value="v3">SNMP v3</Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  name="port"
                  label="Port SNMP"
                  initialValue={161}
                >
                  <Input type="number" min={1} max={65535} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  name="timeout"
                  label="Timeout (secondes)"
                  initialValue={5}
                >
                  <Input type="number" min={1} max={60} />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              name="retries"
              label="Nombre de tentatives"
              initialValue={3}
            >
              <Input type="number" min={1} max={10} style={{ width: 200 }} />
            </Form.Item>
          </Card>

          <SNMPForm form={form} snmpVersion={form.getFieldValue('snmp_version')} />

          <Card title="Paramètres avancés" size="small" style={{ marginTop: 16 }}>
            <Form.Item
              name="is_active"
              label="Activer le routeur"
              valuePropName="checked"
              initialValue={true}
            >
              <Switch />
            </Form.Item>
          </Card>

          <Divider />

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" size="large">
                {selectedRouter ? 'Modifier le routeur' : 'Créer le routeur'}
              </Button>
              {!selectedRouter && (
                <Button 
                  type="default" 
                  size="large"
                  icon={<WifiOutlined />}
                  onClick={handleTestConnectionBeforeCreate}
                >
                  Tester la connexion
                </Button>
              )}
              <Button onClick={() => setModalVisible(false)} size="large">
                Annuler
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Drawer pour les détails du routeur */}
      <Drawer
        title={`Détails du routeur: ${selectedRouter?.name}`}
        placement="right"
        width={800}
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      >
        {selectedRouter && (
          <div>
            <Descriptions title="Informations générales" bordered column={1}>
              <Descriptions.Item label="Nom">{selectedRouter.name}</Descriptions.Item>
              <Descriptions.Item label="Adresse IP">{selectedRouter.ip_address}</Descriptions.Item>
              <Descriptions.Item label="Version SNMP">{formatSNMPVersion(selectedRouter.snmp_version)}</Descriptions.Item>
              <Descriptions.Item label="Port">{selectedRouter.port}</Descriptions.Item>
              <Descriptions.Item label="Timeout">{selectedRouter.timeout}s</Descriptions.Item>
              <Descriptions.Item label="Tentatives">{selectedRouter.retries}</Descriptions.Item>
              <Descriptions.Item label="Statut">
                <Tag color={selectedRouter.is_active ? 'success' : 'error'}>
                  {selectedRouter.is_active ? 'Actif' : 'Inactif'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Créé le">{formatTimestamp(selectedRouter.created_at)}</Descriptions.Item>
              <Descriptions.Item label="Description">{selectedRouter.description || 'Aucune'}</Descriptions.Item>
            </Descriptions>

            <div style={{ marginTop: 24 }}>
              <Space style={{ marginBottom: 16 }}>
                <Button
                  type="primary"
                  icon={<WifiOutlined />}
                  onClick={() => handleTestConnection(selectedRouter.id)}
                >
                  Tester la connexion
                </Button>
                <Button
                  type="default"
                  icon={<SettingOutlined />}
                  onClick={() => handleDiscoverInterfaces(selectedRouter.id)}
                >
                  Découvrir les interfaces
                </Button>
              </Space>

              <Title level={4}>Interfaces</Title>
              {interfacesLoading ? (
                <Spin />
              ) : (
                <Table
                  columns={interfaceColumns}
                  dataSource={interfaces || []}
                  rowKey="id"
                  size="small"
                  pagination={false}
                />
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default Routers;
