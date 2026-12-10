'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Input, Space, Table, Typography } from 'antd';
import { useState } from 'react';
import { request } from '@/client/api';
import { useDebounced } from '@/client/hooks';

/** A mutation that reports the outcome and refreshes admin data. */
export function useAction(fn, { done = 'Saved', onSuccess } = {}) {
  const { message } = App.useApp();
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => {
      message.success(done);
      client.invalidateQueries({ queryKey: ['admin'] });
      onSuccess?.(data);
    },
    onError: (error) => message.error(error.details?.join('; ') ?? error.message),
  });
}

export function AdminTable({ title, path, columns, search = true, query = {}, extra }) {
  const [page, setPage] = useState(1);
  const [text, setText] = useState('');
  const q = useDebounced(text);
  const result = useQuery({
    queryKey: ['admin', path, page, q, query],
    queryFn: () => request(path, { query: { page, q, ...query } }),
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }} wrap>
        <Typography.Title level={3} style={{ margin: 0 }}>
          {title}
        </Typography.Title>
        <Space wrap>
          {search && (
            <Input.Search
              aria-label="Search"
              placeholder="Search"
              allowClear
              onChange={(e) => {
                setText(e.target.value);
                setPage(1);
              }}
            />
          )}
          {extra}
        </Space>
      </Space>
      {result.isError && <Alert type="error" title={result.error.message} style={{ marginBottom: 12 }} />}
      <Table
        rowKey="id"
        columns={columns}
        dataSource={result.data?.data}
        loading={result.isFetching}
        scroll={{ x: 'max-content' }}
        pagination={{
          current: page,
          pageSize: result.data?.meta?.pageSize ?? 20,
          total: result.data?.meta?.total ?? 0,
          onChange: setPage,
          showSizeChanger: false,
        }}
      />
    </>
  );
}

export const date = (value) => new Date(value).toLocaleDateString();
