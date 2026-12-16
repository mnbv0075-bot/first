import rclpy
from rclpy.node import Node
from std_msgs.msg import Float32
 
class CounterPub(Node):
    def __init__(self):
        super().__init__('obstacle_pub')
        self.pub = self.create_publisher(Float32, '/dist_monitor', 10)
        self.timer = self.create_timer(0.05, self.tick)    # 2 Hz
        self.dist = 0.0
        self.counter = 0
 
    def tick(self):
        msg = Float32()
        msg.data = self.dist
        self.pub.publish(msg)
        if self.counter <= 200:
            self.dist += 0.05
        elif self.counter <= 260:
            pass
        elif self.counter <= 350:
            self.dist += 0.15

        self.counter += 1


def main(args=None):
    rclpy.init(args=args)
    node = CounterPub()
    rclpy.spin(node)
    node.destroy_node()
    rclpy.shutdown()


if __name__ == '__main__':
    main()
