'use client';

import { MinusCircleOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import { App, Button, Col, Drawer, Form, Input, InputNumber, Row, Select, Space, Switch, Upload } from 'antd';
import { useState } from 'react';
import { api } from '@/client/api';
import { DAY_NAMES } from '@/lib/constants';
import { ROADSIDE_SERVICES } from '@/lib/roadside';
import { formatMinutes } from '@/lib/hours';
import { useAction } from './shared';

const toMinutes = (value) => {
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
};

/** Uploads straight from the browser using a short-lived signature from our server. */
async function uploadImage(file) {
  const { cloudName, apiKey, timestamp, folder, signature } = await api.post('/admin/uploads');
  const form = new FormData();
  for (const [key, value] of Object.entries({ file, api_key: apiKey, timestamp, folder, signature })) form.append(key, value);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: form });
  if (!response.ok) throw new Error('The image upload failed.');
  return (await response.json()).secure_url;
}

export default function BusinessForm({ business, categories, onClose }) {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const [uploading, setUploading] = useState(false);
  const save = useAction(
    (values) => {
      const body = {
        ...values,
        priceLevel: values.priceLevel ?? null,
        hours: (values.hours ?? []).map((h) => ({ dayOfWeek: h.dayOfWeek, opensAt: toMinutes(h.opens), closesAt: toMinutes(h.closes) })),
        images: values.images ?? [],
      };
      return business.id ? api.put(`/admin/businesses/${business.id}`, body) : api.post('/admin/businesses', body);
    },
    { onSuccess: onClose },
  );

  const initial = {
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    featured: false,
    active: true,
    roadsideServices: [],
    roadsideAvailable: false,
    roadsideVerified: false,
    comesToYou: false,
    images: [],
    ...business,
    hours: business.hours?.map((h) => ({ dayOfWeek: h.dayOfWeek, opens: formatMinutes(h.opensAt), closes: formatMinutes(h.closesAt) })) ?? [],
  };

  async function upload(file) {
    setUploading(true);
    try {
      const url = await uploadImage(file);
      form.setFieldValue('images', [...(form.getFieldValue('images') ?? []), url]);
    } catch (error) {
      message.error(error.message);
    } finally {
      setUploading(false);
    }
    return Upload.LIST_IGNORE;
  }

  const text = (name, label, rules) => (
    <Form.Item name={name} label={label} rules={rules}>
      <Input />
    </Form.Item>
  );
  const required = [{ required: true }];

  return (
    <Drawer
      title={business.id ? 'Edit business' : 'New business'}
      open
      onClose={onClose}
      size="large"
      extra={
        <Button type="primary" onClick={() => form.submit()} loading={save.isPending}>
          Save
        </Button>
      }
    >
      <Form form={form} layout="vertical" initialValues={initial} onFinish={(v) => save.mutate(v)}>
        {text('name', 'Name', required)}
        <Form.Item name="categoryId" label="Category" rules={required}>
          <Select options={categories.map((c) => ({ value: c.id, label: c.name }))} />
        </Form.Item>
        <Form.Item name="description" label="Description">
          <Input.TextArea rows={3} maxLength={2000} />
        </Form.Item>
        <Row gutter={12}>
          <Col span={12}>{text('phone', 'Phone')}</Col>
          <Col span={12}>{text('website', 'Website')}</Col>
          <Col span={12}>
            <Form.Item name="latitude" label="Latitude" rules={required}>
              <InputNumber min={-90} max={90} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="longitude" label="Longitude" rules={required}>
              <InputNumber min={-180} max={180} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={24}>{text('address', 'Street address')}</Col>
          <Col span={12}>{text('city', 'City')}</Col>
          <Col span={12}>{text('state', 'State / province')}</Col>
          <Col span={12}>{text('country', 'Country')}</Col>
          <Col span={12}>{text('postalCode', 'Postal code')}</Col>
          <Col span={12}>{text('timezone', 'Timezone', required)}</Col>
          <Col span={12}>
            <Form.Item name="priceLevel" label="Price level">
              <Select allowClear options={[1, 2, 3, 4].map((n) => ({ value: n, label: '$'.repeat(n) }))} />
            </Form.Item>
          </Col>
        </Row>
        <Space size="large">
          <Form.Item name="featured" label="Featured" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="active" label="Active" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Space>

        <Form.Item name="roadsideServices" label="Roadside help offered">
          <Select mode="multiple" allowClear options={ROADSIDE_SERVICES} />
        </Form.Item>
        <Space size="large" wrap>
          <Form.Item name="roadsideAvailable" label="Available now" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="comesToYou" label="Comes to the customer" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="roadsideVerified" label="Verified" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Space>
        <Row gutter={12}>
          <Col span={12}>{text('whatsapp', 'WhatsApp (with country code)')}</Col>
          <Col span={12}>{text('roadsideRate', 'Approximate rate')}</Col>
        </Row>

        <Form.Item label="Opening hours">
          <Form.List name="hours">
            {(fields, { add, remove }) => (
              <>
                {fields.map((field) => (
                  <Space key={field.key} align="baseline">
                    <Form.Item name={[field.name, 'dayOfWeek']} rules={required}>
                      <Select aria-label="Day" style={{ width: 140 }} options={DAY_NAMES.map((label, value) => ({ value, label }))} />
                    </Form.Item>
                    <Form.Item name={[field.name, 'opens']} rules={required}>
                      <Input type="time" aria-label="Opens" />
                    </Form.Item>
                    <Form.Item name={[field.name, 'closes']} rules={required}>
                      <Input type="time" aria-label="Closes" />
                    </Form.Item>
                    <Button type="text" aria-label="Remove hours" icon={<MinusCircleOutlined />} onClick={() => remove(field.name)} />
                  </Space>
                ))}
                <Button icon={<PlusOutlined />} onClick={() => add({ opens: '09:00', closes: '18:00' })}>
                  Add hours
                </Button>
              </>
            )}
          </Form.List>
        </Form.Item>

        <Form.Item name="images" label="Image URLs (https)">
          <Select mode="tags" open={false} />
        </Form.Item>
        <Upload accept="image/*" beforeUpload={upload} showUploadList={false}>
          <Button icon={<UploadOutlined />} loading={uploading}>
            Upload image
          </Button>
        </Upload>
      </Form>
    </Drawer>
  );
}
