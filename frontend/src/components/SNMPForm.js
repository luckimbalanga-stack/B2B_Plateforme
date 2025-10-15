import React from 'react';
import { Form, Input, Select, Card, Alert, Row, Col } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';

const { Option } = Select;

const SNMPForm = ({ form, snmpVersion }) => {
  const renderSNMPv1v2cFields = () => (
    <Card title="Configuration SNMP v1/v2c" size="small" style={{ marginTop: 16 }}>
      <Form.Item
        name="community"
        label="Community String"
        rules={[{ required: true, message: 'Community string requis pour SNMP v1/v2c' }]}
        tooltip="Chaîne de communauté SNMP (ex: public, private)"
      >
        <Input placeholder="public" />
      </Form.Item>
      
      <Alert
        message="SNMP v1/v2c"
        description="Version simple avec authentification par community string. Moins sécurisée mais compatible avec la plupart des équipements."
        type="info"
        showIcon
        icon={<InfoCircleOutlined />}
        style={{ marginTop: 16 }}
      />
    </Card>
  );

  const renderSNMPv3Fields = () => (
    <Card title="Configuration SNMP v3" size="small" style={{ marginTop: 16 }}>
      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="username"
            label="Nom d'utilisateur"
            rules={[{ required: true, message: 'Nom d\'utilisateur requis pour SNMP v3' }]}
            tooltip="Nom d'utilisateur SNMP v3"
          >
            <Input placeholder="snmpuser" />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            name="auth_protocol"
            label="Protocole d'authentification"
            rules={[{ required: true, message: 'Protocole d\'authentification requis' }]}
            tooltip="Algorithme d'authentification"
          >
            <Select placeholder="Sélectionner le protocole">
              <Option value="MD5">MD5</Option>
              <Option value="SHA">SHA</Option>
              <Option value="SHA224">SHA224</Option>
              <Option value="SHA256">SHA256</Option>
              <Option value="SHA384">SHA384</Option>
              <Option value="SHA512">SHA512</Option>
            </Select>
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="auth_password"
            label="Mot de passe d'authentification"
            rules={[{ required: true, message: 'Mot de passe d\'authentification requis' }]}
            tooltip="Mot de passe pour l'authentification"
          >
            <Input.Password placeholder="Mot de passe" />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            name="priv_protocol"
            label="Protocole de chiffrement"
            tooltip="Algorithme de chiffrement (optionnel)"
          >
            <Select placeholder="Sélectionner le protocole" allowClear>
              <Option value="DES">DES</Option>
              <Option value="3DES">3DES</Option>
              <Option value="AES">AES</Option>
              <Option value="AES192">AES192</Option>
              <Option value="AES256">AES256</Option>
            </Select>
          </Form.Item>
        </Col>
      </Row>

      <Form.Item
        name="priv_password"
        label="Mot de passe de chiffrement"
        tooltip="Mot de passe pour le chiffrement (requis si protocole de chiffrement sélectionné)"
        dependencies={['priv_protocol']}
        rules={[
          ({ getFieldValue }) => ({
            required: !!getFieldValue('priv_protocol'),
            message: 'Mot de passe de chiffrement requis si protocole de chiffrement sélectionné'
          })
        ]}
      >
        <Input.Password placeholder="Mot de passe de chiffrement" />
      </Form.Item>

      <Alert
        message="SNMP v3"
        description="Version sécurisée avec authentification et chiffrement. Recommandée pour les environnements de production."
        type="success"
        showIcon
        icon={<InfoCircleOutlined />}
        style={{ marginTop: 16 }}
      />
    </Card>
  );

  return (
    <div>
      {snmpVersion === 'v1' || snmpVersion === 'v2c' ? renderSNMPv1v2cFields() : null}
      {snmpVersion === 'v3' ? renderSNMPv3Fields() : null}
      {!snmpVersion && (
        <Card title="Configuration SNMP" size="small" style={{ marginTop: 16 }}>
          <Alert
            message="Sélectionnez une version SNMP"
            description="Veuillez d'abord sélectionner une version SNMP pour configurer les paramètres d'authentification."
            type="info"
            showIcon
          />
        </Card>
      )}
    </div>
  );
};

export default SNMPForm;
