from setuptools import find_packages, setup

package_name = 'midterm'

setup(
    name=package_name,
    version='0.0.0',
    packages=find_packages(exclude=['test']),
    data_files=[
        ('share/ament_index/resource_index/packages',
            ['resource/' + package_name]),
        ('share/' + package_name, ['package.xml']),
    ],
    install_requires=['setuptools'],
    zip_safe=True,
    maintainer='ckh',
    maintainer_email='ckh@todo.todo',
    description='TODO: Package description',
    license='TODO: License declaration',
    extras_require={
        'test': [
            'pytest',
        ],
    },
    entry_points={
        'console_scripts': [
            'float_publisher = midterm.midterm1_pub:main',
            'float_subscriber = midterm.midterm1_sub:main',
            'obstacle_pub = midterm.obstacle_pub:main',
            'obstacle_sub = midterm.obstacle_sub:main',
            'ttc_calc = midterm.Midterm3_ttc:main',
            'ttc_alert = midterm.Midterm3_alert:main',
        ],
    },
)
