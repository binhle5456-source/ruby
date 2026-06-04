import { Box, Typography, Stepper, Step, StepLabel, StepConnector, stepConnectorClasses } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { styled } from '@mui/material/styles';

const CustomConnector = styled(StepConnector)(() => ({
  [`&.${stepConnectorClasses.alternativeLabel}`]: {
    top: 14,
  },
  [`&.${stepConnectorClasses.active}`]: {
    [`& .${stepConnectorClasses.line}`]: {
      background: 'linear-gradient(90deg, #00D4AA, #0A1628)',
    },
  },
  [`&.${stepConnectorClasses.completed}`]: {
    [`& .${stepConnectorClasses.line}`]: {
      backgroundColor: '#00D4AA',
    },
  },
  [`& .${stepConnectorClasses.line}`]: {
    height: 2,
    border: 0,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
  },
}));

interface StepProgressBarProps {
  steps: string[];
  activeStep: number;
}

export default function StepProgressBar({ steps, activeStep }: StepProgressBarProps) {
  return (
    <Box sx={{ width: '100%', py: 2 }}>
      <Stepper alternativeLabel activeStep={activeStep} connector={<CustomConnector />}>
        {steps.map((label, index) => {
          const completed = index < activeStep;
          return (
            <Step key={label} completed={completed}>
              <StepLabel
                StepIconComponent={() => (
                  <Box
                    sx={{
                      width: 30,
                      height: 30,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: completed ? '#00D4AA' : index === activeStep ? '#0A1628' : '#E2E8F0',
                      color: completed ? '#0A1628' : index === activeStep ? '#FFF' : '#94A3B8',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      transition: 'all 0.3s ease',
                      boxShadow: index === activeStep ? '0 0 0 4px rgba(10,22,40,0.12)' : 'none',
                    }}
                  >
                    {completed ? <CheckCircleIcon sx={{ fontSize: 18 }} /> : index + 1}
                  </Box>
                )}
              >
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: index === activeStep ? 700 : 500,
                    color: index === activeStep ? '#0A1628' : completed ? '#00D4AA' : '#94A3B8',
                  }}
                >
                  {label}
                </Typography>
              </StepLabel>
            </Step>
          );
        })}
      </Stepper>
    </Box>
  );
}
