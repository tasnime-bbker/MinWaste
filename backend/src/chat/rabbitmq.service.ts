import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as amqp from 'amqplib';
import { ChatMessage } from './chat.types';

@Injectable()
export class RabbitMqService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqService.name);
  private readonly rabbitUrl = process.env.RABBITMQ_URL ?? 'amqp://localhost:5672';
  private readonly exchangeName = 'chat.exchange';
  private readonly queueName = 'chat.websocket.broadcast';

  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.Channel | null = null;

  async onModuleInit(): Promise<void> {
    await this.connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }

  async publishMessage(message: ChatMessage): Promise<boolean> {
    if (!this.channel) {
      return false;
    }

    return this.channel.publish(this.exchangeName, '', Buffer.from(JSON.stringify(message)));
  }

  async consumeMessages(onMessage: (message: ChatMessage) => void): Promise<boolean> {
    if (!this.channel) {
      return false;
    }

    await this.channel.consume(this.queueName, (rawMessage: amqp.ConsumeMessage | null) => {
      if (!rawMessage) {
        return;
      }

      try {
        const parsedMessage = JSON.parse(rawMessage.content.toString()) as ChatMessage;
        onMessage(parsedMessage);
      } catch (error) {
        this.logger.error('Failed to parse RabbitMQ chat message', error as Error);
      } finally {
        this.channel?.ack(rawMessage);
      }
    });

    return true;
  }

  private async connect(): Promise<void> {
    try {
      this.connection = await amqp.connect(this.rabbitUrl);
      this.channel = await this.connection.createChannel();

      await this.channel.assertExchange(this.exchangeName, 'fanout', { durable: false });
      await this.channel.assertQueue(this.queueName, { durable: false });
      await this.channel.bindQueue(this.queueName, this.exchangeName, '');

      this.logger.log(`RabbitMQ connected at ${this.rabbitUrl}`);
    } catch (error) {
      this.logger.warn('RabbitMQ unavailable, chat falls back to direct websocket broadcast.');
      this.logger.debug((error as Error).message);
      this.connection = null;
      this.channel = null;
    }
  }
}
