import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  type SqsRuntimeClient,
  type SqsRuntimeRequestOptions,
  SqsWorkerManager,
} from '@idenstra/messaging-runtime/core';
import {
  AbstractNestSqsWorkerHost,
  NestSqsWorkerLoggerAdapter,
  type SqsWorkerServiceLifecycle,
} from '@idenstra/messaging-runtime/nest';
import { type LoggerService, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

const timeout = 10_000;
const lifecycleToken = Symbol('worker lifecycle');
const queueUrl = 'https://queue.test/messages';

class WorkerHost extends AbstractNestSqsWorkerHost {
  constructor(lifecycle: SqsWorkerServiceLifecycle) {
    super(lifecycle);
  }

  running() {
    return this.snapshotWorkerStatus()[0]?.running;
  }
}

function applicationModule(manager: SqsWorkerServiceLifecycle) {
  @Module({
    providers: [
      { provide: lifecycleToken, useValue: manager },
      {
        provide: WorkerHost,
        inject: [lifecycleToken],
        useFactory: (lifecycle: SqsWorkerServiceLifecycle) => new WorkerHost(lifecycle),
      },
    ],
  })
  class WorkerModule {}

  return WorkerModule;
}

class FakeSqs implements SqsRuntimeClient {
  readonly deletions: string[] = [];
  readonly settled = Promise.withResolvers<void>();
  private received = false;

  async receiveMessage(_input: unknown, options?: SqsRuntimeRequestOptions) {
    if (!this.received) {
      this.received = true;
      return { $metadata: {}, Messages: [{ MessageId: 'fixture', ReceiptHandle: 'fixture-receipt', Body: 'hello' }] };
    }
    const signal = options?.abortSignal;
    assert.ok(signal);
    if (!signal.aborted) {
      await new Promise<void>((resolve) => {
        signal.addEventListener('abort', () => resolve(), { once: true });
      });
    }
    return { $metadata: {}, Messages: [] };
  }

  async deleteMessage(input: { ReceiptHandle?: string }) {
    this.recordDeletion(input);
  }

  async deleteMessageBatch(input: Parameters<SqsRuntimeClient['deleteMessageBatch']>[0]) {
    const Successful = (input.Entries ?? []).map((entry) => {
      assert.ok(entry.Id);
      this.recordDeletion(entry);
      return { Id: entry.Id };
    });
    return { $metadata: {}, Successful, Failed: [] };
  }

  async changeMessageVisibility() {}

  private recordDeletion(input: { ReceiptHandle?: string }) {
    assert.equal(input.ReceiptHandle, 'fixture-receipt');
    this.deletions.push(input.ReceiptHandle);
    this.settled.resolve();
  }
}

test('Nest wires the host, runs and settles a message, then stops polling', { timeout }, async () => {
  const client = new FakeSqs();
  const manager = new SqsWorkerManager(client);
  const payloads: string[] = [];
  manager.register({
    name: 'fixture',
    queueUrl,
    decodePayload: (message) => message.body ?? '',
    async handle({ payload }) {
      payloads.push(payload);
      return { action: 'delete' };
    },
    config: { waitTimeSeconds: 0, heartbeatIntervalMs: 0, concurrency: 1 },
  });

  const context = await NestFactory.createApplicationContext(applicationModule(manager), {
    logger: false,
    abortOnError: false,
  });
  const host = context.get(WorkerHost);
  try {
    assert.equal(host.running(), true);
    await client.settled.promise;
    assert.deepEqual(payloads, ['hello']);
  } finally {
    await context.close();
  }
  assert.equal(host.running(), false);
  assert.deepEqual(client.deletions, ['fixture-receipt']);
});

test('Nest rejects bootstrap if the worker fails before starting', { timeout }, async () => {
  const client = new FakeSqs();
  const manager = new SqsWorkerManager(client);
  const failure = new Error('worker fixture failed to start');
  manager.register({
    name: 'fixture',
    queueUrl,
    async handle() {},
    lifecycle: {
      beforeStart() {
        throw failure;
      },
    },
  });

  await assert.rejects(
    NestFactory.createApplicationContext(applicationModule(manager), { logger: false, abortOnError: false }),
    (error) =>
      error instanceof AggregateError &&
      error.errors.some((cause: unknown) => cause instanceof Error && cause.cause === failure),
  );
  assert.equal(manager.getStatus()[0]?.running, false);
  assert.deepEqual(client.deletions, []);
});

test('Nest logger types and fallback work through the installed adapter', () => {
  const messages: string[] = [];
  const logger: LoggerService = {
    log(value: string) {
      messages.push(value);
    },
    warn() {},
    error() {},
  };
  new NestSqsWorkerLoggerAdapter(logger).debug('fixture', { status: 'ready' });
  assert.deepEqual(messages, ['fixture {"status":"ready"}']);
});
